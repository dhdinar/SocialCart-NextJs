import { API_ENDPOINTS, apiRequest, getToken } from "./api";
import { getIdentity } from "./auth";

/*
Cart storage.

The browser copy in localStorage is what every page reads and writes, so the cart works the same
for everyone. For a signed-in account the database holds the real cart (GET/PUT /api/cart):
- each saveCart() also sends the cart to the server, shortly after the last change;
- on page load and on sign-in the browser copy is replaced by the account's cart, and a cart
  built as a guest is added into it;
- on sign-out the browser copy is emptied; the account's cart stays in the database.
*/

export const CART_KEY = "socialcart-cart";
export const CART_COUNT_KEY = "socialcart-cart-count";
export const CART_CHANGE_EVENT = "cart-change";
// Which account the browser copy belongs to. Empty means it is a guest cart.
const CART_OWNER_KEY = "socialcart-cart-owner";
// Set while the browser copy has changes the server has not stored yet.
const CART_PENDING_KEY = "socialcart-cart-pending";
const UPLOAD_DELAY_MS = 300;

let uploadTimer = null;
let localVersion = 0;
let syncInFlight = null;

const isBrowser = () => typeof window !== "undefined";

export function getStoredCart() {
  if (!isBrowser()) return [];
  try {
    const cart = JSON.parse(window.localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

function writeLocalCart(cart) {
  window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.localStorage.setItem(
    CART_COUNT_KEY,
    String(cart.reduce((total, item) => total + (Number(item.quantity) || 0), 0)),
  );
  window.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

/** Saves the cart in the browser and, for a signed-in account, in the database. */
export function saveCart(cart) {
  const list = Array.isArray(cart) ? cart : [];
  localVersion += 1;
  writeLocalCart(list);
  if (currentOwner()) {
    window.localStorage.setItem(CART_PENDING_KEY, "1");
    scheduleUpload();
  }
}

function currentOwner() {
  const token = getToken();
  if (!token) return "";
  return getIdentity(token).username || "account";
}

function toRequestItems(cart) {
  return cart
    .map((item) => ({
      productId: Number(item.productId ?? item.id),
      quantity: Math.floor(Number(item.quantity) || 0),
    }))
    .filter((item) => Number.isFinite(item.productId) && item.quantity > 0);
}

/** Server lines, keeping any extra details the browser copy already had for the same product. */
function fromServer(data, previous = []) {
  const items = Array.isArray(data) ? data : data?.items;
  if (!Array.isArray(items)) return null;
  const known = new Map(previous.map((item) => [String(item.id), item]));
  return items.map((item) => ({ ...known.get(String(item.id)), ...item }));
}

function scheduleUpload() {
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(() => {
    uploadTimer = null;
    void uploadCart();
  }, UPLOAD_DELAY_MS);
}

async function uploadCart() {
  const owner = currentOwner();
  if (!owner) return;
  // The browser copy is not this account's cart yet: merge instead of overwriting.
  if (window.localStorage.getItem(CART_OWNER_KEY) !== owner) {
    await syncCartWithAccount();
    return;
  }
  const version = localVersion;
  const sent = getStoredCart();
  try {
    const data = await apiRequest(API_ENDPOINTS.cart, {
      method: "PUT",
      body: JSON.stringify({ items: toRequestItems(sent) }),
    });
    if (version !== localVersion || currentOwner() !== owner) return;
    window.localStorage.removeItem(CART_PENDING_KEY);
    // The server drops products no longer for sale and caps quantities at the stock.
    const stored = fromServer(data, sent);
    if (stored) writeLocalCart(stored);
  } catch {
    // Keep the pending flag: the next page load sends the browser copy again.
  }
}

/**
 * Brings the browser copy in line with the signed-in account, or back to a guest cart after
 * sign-out. Safe to call often; concurrent calls share one request.
 */
export function syncCartWithAccount() {
  if (!isBrowser()) return Promise.resolve();
  if (!syncInFlight) {
    syncInFlight = runSync().finally(() => {
      syncInFlight = null;
    });
  }
  return syncInFlight;
}

async function runSync() {
  const owner = currentOwner();
  const storedOwner = window.localStorage.getItem(CART_OWNER_KEY) || "";

  if (!owner) {
    if (storedOwner) {
      // Signed out: the account's cart stays in the database, this browser starts a guest cart.
      clearTimeout(uploadTimer);
      window.localStorage.removeItem(CART_OWNER_KEY);
      window.localStorage.removeItem(CART_PENDING_KEY);
      localVersion += 1;
      writeLocalCart([]);
    }
    return;
  }

  if (storedOwner === owner) {
    if (window.localStorage.getItem(CART_PENDING_KEY)) {
      await uploadCart();
      return;
    }
    const version = localVersion;
    try {
      const data = await apiRequest(API_ENDPOINTS.cart);
      if (version !== localVersion || currentOwner() !== owner) return;
      const stored = fromServer(data, getStoredCart());
      if (stored) writeLocalCart(stored);
    } catch {
      // Offline or server down: keep showing the browser copy.
    }
    return;
  }

  // Signed in with a guest cart (no owner) or another account's leftovers in the browser.
  try {
    const data = await apiRequest(API_ENDPOINTS.cart);
    if (currentOwner() !== owner) return;
    const serverItems = fromServer(data) || [];
    const guestItems = storedOwner ? [] : getStoredCart();

    let merged = serverItems;
    if (guestItems.length) {
      const byId = new Map(serverItems.map((item) => [String(item.id), { ...item }]));
      for (const item of guestItems) {
        const key = String(item.productId ?? item.id);
        const existing = byId.get(key);
        if (existing) {
          existing.quantity = (Number(existing.quantity) || 0) + (Number(item.quantity) || 0);
        } else {
          byId.set(key, { ...item });
        }
      }
      merged = [...byId.values()];
      const saved = await apiRequest(API_ENDPOINTS.cart, {
        method: "PUT",
        body: JSON.stringify({ items: toRequestItems(merged) }),
      });
      if (currentOwner() !== owner) return;
      merged = fromServer(saved, merged) || merged;
    }

    window.localStorage.setItem(CART_OWNER_KEY, owner);
    window.localStorage.removeItem(CART_PENDING_KEY);
    localVersion += 1;
    writeLocalCart(merged);
  } catch {
    // Could not reach the account's cart: keep the guest cart and try again next time.
  }
}
