import { API_ENDPOINTS, apiRequest, getToken } from "./api.js";

export const FOLLOW_CHANGE_EVENT = "shop-follow-change";
const statusRequests = new Map();

export function shopHandle(username) {
  return String(username || "").trim().replace(/^@/, "");
}

export function getShopUsername(shop) {
  if (!shop || typeof shop !== "object") return "";
  return shopHandle(
    shop.username ||
    shop.ownerUsername ||
    shop.shopUsername ||
    shop.handle ||
    shop.owner?.username ||
    shop.data?.username ||
    "",
  );
}

function readPage(data) {
  if (!Array.isArray(data?.content)) {
    throw new Error("Could not read the shop follow list. Please try again.");
  }
  return data;
}

export async function getFollowedShops({ page = 0, size = 20, signal } = {}) {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  return readPage(await apiRequest(`${API_ENDPOINTS.following}?${query}`, { signal }));
}

export async function getShopFollowers(username, { page = 0, size = 20, signal } = {}) {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  return readPage(await apiRequest(`${API_ENDPOINTS.shopFollowers(shopHandle(username))}?${query}`, { signal, skipAuth: true }));
}

export function getShopFollowersCount(username, { signal } = {}) {
  return apiRequest(API_ENDPOINTS.shopFollowersCount(shopHandle(username)), { signal, skipAuth: true })
    .then((data) => {
      if (typeof data === "number") return { followersCount: data };
      if (typeof data === "string" && Number.isFinite(Number(data))) {
        return { followersCount: Number(data) };
      }
      if (data && typeof data === "object") {
        const count = data.followersCount ?? data.followerCount ?? data.count
          ?? data.totalFollowers ?? data.totalElements ?? data.followers;
        if (count != null && count !== "" && Number.isFinite(Number(count))) {
          return { ...data, followersCount: Number(count) };
        }
      }
      throw new Error("Could not read the shop follower count.");
    });
}

export function getShopFollowStatus(username) {
  const handle = shopHandle(username);
  const key = JSON.stringify([getToken(), handle]);
  if (!statusRequests.has(key)) {
    const request = apiRequest(API_ENDPOINTS.shopFollowStatus(handle))
      .finally(() => {
        if (statusRequests.get(key) === request) statusRequests.delete(key);
      });
    statusRequests.set(key, request);
  }
  return statusRequests.get(key);
}

export async function setShopFollowing(username, following) {
  const handle = shopHandle(username);
  const token = getToken();
  if (!token) throw new Error("Please log in to follow this shop.");
  const data = await apiRequest(API_ENDPOINTS.followShop(handle), {
    method: following ? "POST" : "DELETE",
  });
  statusRequests.delete(JSON.stringify([token, handle]));
  if (typeof window !== "undefined" && token === getToken()) {
    window.dispatchEvent(new CustomEvent(FOLLOW_CHANGE_EVENT, {
      detail: { ...data, shopUsername: handle },
    }));
  }
  return data;
}
