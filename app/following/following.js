"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import useAccountSession from "../components/account/useAccountSession";
import { apiRequest } from "../lib/api";
import { getProductImage, getShopImage } from "../lib/catalog";
import {
  FOLLOW_CHANGE_EVENT,
  getFollowedShops,
  getShopUsername,
  setShopFollowing,
} from "../lib/shopFollows";
import { getStoredCart, saveCart } from "../shopData";
import styles from "./following.module.css";

const SHOP_LIMIT = 50;
const PRODUCTS_PAGE_SIZE = 48;
const MAX_PAGES_PER_SHOP = 20;
const ROWS_PER_STEP = 3;
const DAY = 86400000;
const TINTS = ["#f2f2f2", "#ececec", "#f5f5f5", "#eeeeee", "#f0f0f0", "#e9e9e9"];

const money = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function Icon({ name, size = 18, strokeWidth = 1.7 }) {
  const paths = {
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
      </>
    ),
    bag: (
      <>
        <path d="M5.5 8h13l-1 12.5h-11L5.5 8Z" />
        <path d="M9 10V7a3 3 0 0 1 6 0v3" />
      </>
    ),
    check: <path d="m5 12 4.5 4.5L19 7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    shop: (
      <path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6" />
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    userPlus: (
      <>
        <circle cx="9.5" cy="8" r="3.5" />
        <path d="M3 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" />
      </>
    ),
    userCheck: (
      <>
        <circle cx="9.5" cy="8" r="3.5" />
        <path d="M3 20a6.5 6.5 0 0 1 13 0M16 11.5l2 2 4-4" />
      </>
    ),
    chevronDown: <path d="m6 9 6 6 6-6" />,
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m3 17 6-6 4 4 3-3 5 5" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const shopNameOf = (shop) =>
  shop.shopName || shop.shopname || shop.name || getShopUsername(shop);

const initialsOf = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("") || "?";

const regularPrice = (product) =>
  product.price == null || product.price === "" ? NaN : Number(product.price);

const priceOf = (product) => {
  const original = regularPrice(product);
  const discount =
    product.discountPrice == null || product.discountPrice === ""
      ? NaN
      : Number(product.discountPrice);
  return Number.isFinite(discount) && discount >= 0 && discount < original
    ? discount
    : original;
};

const isOnSale = (product) => priceOf(product) < regularPrice(product);

const addedAt = (product) => {
  const time = Date.parse(
    product.createdAt || product.createdDate || product.publishedAt || "",
  );
  return Number.isFinite(time) && time <= Date.now() + 60000 ? time : null;
};

function relativeTime(time) {
  const diff = Math.max(0, Date.now() - time);
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "Just now";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (time >= today.getTime()) return hours < 12 ? `${hours}h ago` : "Today";
  const days = Math.ceil((today.getTime() - time) / DAY);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "Last week";
  return new Date(time).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.getTime();
}

const isThisWeek = (product) => {
  const time = addedAt(product);
  return time != null && Date.now() - time < 7 * DAY;
};

function SafeImage({ src, alt = "", sizes, className }) {
  const [failed, setFailed] = useState("");
  if (!src || failed === src) return null;
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized
      className={className}
      onError={() => setFailed(src)}
    />
  );
}

function ShopAvatar({ shop, size = "md", tint }) {
  const name = shopNameOf(shop);
  return (
    <span
      className={`${styles.avatar} ${styles[`avatar_${size}`]}`}
      style={{ "--tint": tint }}
      aria-hidden="true"
    >
      <span>{initialsOf(name)}</span>
      <SafeImage
        src={getShopImage(shop)}
        sizes={size === "sm" ? "20px" : "46px"}
        className={styles.cover}
      />
    </span>
  );
}

function UnfollowDialog({ shop, onCancel, onConfirm, onDone }) {
  const dialogRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = shopNameOf(shop);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const cancel = () => {
    if (!busy) onCancel();
  };

  const confirm = async () => {
    setBusy(true);
    setError("");
    const result = await onConfirm();
    if (result === true) {
      onDone();
      return;
    }
    setBusy(false);
    setError(typeof result === "string" ? result : "Could not unfollow. Try again.");
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="unfollow-title"
      aria-describedby="unfollow-text"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) cancel();
      }}
    >
      <div className={styles.dialogBody}>
        <span className={styles.dialogAvatar}>
          <ShopAvatar shop={shop} tint={shop.tint} />
        </span>
        <h2 id="unfollow-title">Unfollow {name}?</h2>
        <p id="unfollow-text">
          Their new products won&apos;t show up in your following feed anymore.
          You can follow them again anytime.
        </p>
        {error && (
          <p className={styles.dialogError} role="alert">
            {error}
          </p>
        )}
        <div className={styles.dialogActions}>
          <button
            type="button"
            className={styles.dialogCancel}
            onClick={cancel}
            disabled={busy}
            autoFocus
          >
            Cancel
          </button>
          <button
            type="button"
            className={styles.dialogConfirm}
            onClick={confirm}
            disabled={busy}
          >
            {busy ? "Unfollowing…" : "Unfollow"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function FollowButton({ shop, follow, compact = false }) {
  const name = shopNameOf(shop);
  const state = follow.get(getShopUsername(shop)) || { following: true };
  const label = state.busy
    ? "Updating"
    : state.following
      ? `Unfollow ${name}`
      : `Follow ${name}`;
  return (
    <button
      type="button"
      className={`${styles.followButton}${compact ? ` ${styles.followCompact}` : ""}${state.following ? ` ${styles.isFollowing}` : ""}`}
      onClick={() => follow.toggle(shop)}
      disabled={state.busy}
      aria-pressed={state.following}
      aria-label={label}
      title={state.error || label}
    >
      <Icon
        name={state.busy ? "refresh" : state.following ? "userCheck" : "userPlus"}
        size={compact ? 14 : 16}
        strokeWidth={1.9}
      />
      {!compact && <span>{state.following ? "Following" : "Follow"}</span>}
    </button>
  );
}

function ProductCard({ product, accountShell, follow }) {
  const [state, setState] = useState("idle");
  const [message, setMessage] = useState("");
  const image = getProductImage(product);
  const price = priceOf(product);
  const sale = isOnSale(product);
  const time = addedAt(product);
  const shop = product.followedShop;
  const shopHref = `/shops/${encodeURIComponent(getShopUsername(shop))}`;
  const productHref = `/shop/product/${encodeURIComponent(product.id)}${accountShell ? "?accountShell=true" : ""}`;
  const name = product.name || "Untitled product";
  const unavailable =
    !Number.isFinite(price) ||
    price < 0 ||
    (product.stockQuantity != null && Number(product.stockQuantity) <= 0);

  useEffect(() => {
    if (state !== "added") return;
    const timer = setTimeout(() => setState("idle"), 1800);
    return () => clearTimeout(timer);
  }, [state]);

  const addToCart = () => {
    try {
      const stored = getStoredCart();
      const cart = Array.isArray(stored) ? stored : [];
      const existing = cart.find((item) => String(item.id) === String(product.id));
      const quantity = Math.max(0, Number(existing?.quantity) || 0) + 1;
      if (product.stockQuantity != null && quantity > Number(product.stockQuantity)) {
        setState("idle");
        setMessage("All available stock is already in your cart.");
        return;
      }
      const { followedShop, ...rest } = product;
      const item = {
        ...rest,
        shop: shopNameOf(followedShop),
        price,
        image,
        quantity,
      };
      saveCart(
        existing
          ? cart.map((entry) => (String(entry.id) === String(product.id) ? item : entry))
          : [...cart, item],
      );
      setState("added");
      setMessage(`${name} added to your cart (${quantity}).`);
    } catch {
      setState("idle");
      setMessage("Your cart could not be saved. Please try again.");
    }
  };

  return (
    <article className={styles.card}>
      <div className={styles.media} style={{ "--tint": product.tint }}>
        <Link href={productHref} className={styles.mediaLink} aria-label={name}>
          {image ? (
            <SafeImage
              src={image}
              alt=""
              sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 240px"
              className={styles.cover}
            />
          ) : null}
          <span className={styles.placeholder} aria-hidden="true">
            <Icon name="image" size={22} />
          </span>
        </Link>
        <div className={styles.badges}>
          {time != null && <span className={styles.timeBadge}>{relativeTime(time)}</span>}
          {sale && (
            <span className={styles.saleBadge}>
              −{Math.round((1 - price / regularPrice(product)) * 100)}%
            </span>
          )}
        </div>
        <button
          type="button"
          className={`${styles.bagButton}${state === "added" ? ` ${styles.bagAdded}` : ""}`}
          onClick={addToCart}
          disabled={unavailable}
          aria-label={unavailable ? `${name} is unavailable` : `Add ${name} to cart`}
          title={unavailable ? "Unavailable" : state === "added" ? "Added to cart" : "Add to cart"}
        >
          <Icon name={state === "added" ? "check" : "bag"} size={17} strokeWidth={state === "added" ? 2.4 : 1.8} />
        </button>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardShopRow}>
          <Link href={shopHref} className={styles.cardShop}>
            <ShopAvatar shop={shop} size="sm" tint={shop.tint} />
            <span>{shopNameOf(shop)}</span>
          </Link>
          <FollowButton shop={shop} follow={follow} compact />
        </div>
        <h3 className={styles.cardTitle}>
          <Link href={productHref} title={name}>
            {name}
          </Link>
        </h3>
        <p className={styles.cardPrice}>
          {Number.isFinite(price) && price >= 0 ? money.format(price) : "Price unavailable"}
          {sale && <del>{money.format(regularPrice(product))}</del>}
          {unavailable && Number.isFinite(price) && <span className={styles.soldOut}>Sold out</span>}
        </p>
      </div>
      <span className={styles.srOnly} role="status">
        {message}
      </span>
    </article>
  );
}

function SidebarSkeleton() {
  return (
    <div className={styles.shopList} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <div className={styles.shopSkeleton} key={index}>
          <span />
          <div>
            <i />
            <i />
          </div>
        </div>
      ))}
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className={styles.grid} role="status" aria-busy="true">
      <span className={styles.srOnly}>Loading products from shops you follow…</span>
      {Array.from({ length: 8 }, (_, index) => (
        <div className={styles.cardSkeleton} key={index} aria-hidden="true">
          <span />
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}

function StateCard({ kind, onRetry }) {
  const content = {
    anonymous: {
      icon: "lock",
      title: "Log in to see your shops",
      text: "Follow shops you love and their newest products will show up here.",
      action: (
        <Link href="/authentication/login" className={styles.primaryButton}>
          Log in
        </Link>
      ),
    },
    empty: {
      icon: "shop",
      title: "You're not following any shops yet",
      text: "Follow a few shops and their latest products will land here first.",
      action: (
        <Link href="/shop" className={styles.primaryButton}>
          Discover shops
        </Link>
      ),
    },
    error: {
      icon: "refresh",
      title: "We couldn't load your feed",
      text: "Check your connection and try again.",
      action: (
        <button type="button" className={styles.primaryButton} onClick={onRetry}>
          Try again
        </button>
      ),
    },
    noProducts: {
      icon: "bag",
      title: "No products here yet",
      text: "The shops you follow haven't listed anything that matches.",
      action: null,
    },
  }[kind];

  return (
    <div className={styles.stateCard} role={kind === "error" ? "alert" : undefined}>
      <span className={styles.stateIcon}>
        <Icon name={content.icon} size={26} />
      </span>
      <h2>{content.title}</h2>
      <p>{content.text}</p>
      {content.action}
    </div>
  );
}

async function loadShopProducts(username, signal) {
  const products = [];
  for (let page = 0; page < MAX_PAGES_PER_SHOP; page += 1) {
    const query = new URLSearchParams({
      page: String(page),
      size: String(PRODUCTS_PAGE_SIZE),
      sort: "newest",
    });
    const data = await apiRequest(
      `/api/shops/${encodeURIComponent(username)}/products?${query}`,
      { signal },
    );
    const list = Array.isArray(data) ? data : data?.content || data?.products || [];
    products.push(...list);
    const finished =
      Array.isArray(data) ||
      !list.length ||
      data.last === true ||
      (Number.isFinite(data.totalPages) && page + 1 >= data.totalPages);
    if (finished) break;
  }
  return products;
}

async function loadFeed(signal) {
  const page = await getFollowedShops({ page: 0, size: SHOP_LIMIT, signal });
  const shops = page.content
    .filter((shop) => getShopUsername(shop))
    .map((shop, index) => ({ ...shop, tint: TINTS[index % TINTS.length] }));

  const results = await Promise.allSettled(
    shops.map((shop) => loadShopProducts(getShopUsername(shop), signal)),
  );

  const products = [];
  let failures = 0;
  results.forEach((result, index) => {
    if (result.status !== "fulfilled") {
      failures += 1;
      return;
    }
    result.value.forEach((product, position) => {
      if (product?.id == null) return;
      if (product.status && String(product.status).toUpperCase() !== "ACTIVE") return;
      products.push({
        ...product,
        followedShop: shops[index],
        tint: TINTS[(index + position) % TINTS.length],
        feedOrder: position,
      });
    });
  });

  if (shops.length && failures === shops.length) {
    throw new Error("Could not load products from the shops you follow.");
  }

  return {
    shops,
    products,
    totalShops: page.totalElements ?? shops.length,
  };
}

function FollowingFeed({ accountShell }) {
  const [resource, setResource] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [activeShop, setActiveShop] = useState("all");
  const [shopQuery, setShopQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [rows, setRows] = useState(ROWS_PER_STEP);
  const [columns, setColumns] = useState(4);
  const [gridElement, setGridElement] = useState(null);
  const [followState, setFollowState] = useState({});
  const [confirmShop, setConfirmShop] = useState(null);
  const loadedShops = useRef(new Set());

  useEffect(() => {
    const controller = new AbortController();
    loadFeed(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        loadedShops.current = new Set(
          data.shops.map((shop) => getShopUsername(shop).toLowerCase()),
        );
        setResource({ status: "ready", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResource({ status: "error", error: error.message });
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const refresh = (event) => {
      const username = String(event.detail?.shopUsername || "").toLowerCase();
      if (username && loadedShops.current.has(username)) {
        if (typeof event.detail?.following === "boolean") {
          setFollowState((current) => ({
            ...current,
            [username]: { ...current[username], following: event.detail.following },
          }));
        }
        return;
      }
      setAttempt((value) => value + 1);
    };
    window.addEventListener(FOLLOW_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, refresh);
  }, []);

  useEffect(() => {
    if (!gridElement) return;
    const measure = () => {
      const count = getComputedStyle(gridElement)
        .gridTemplateColumns.split(" ")
        .filter(Boolean).length;
      if (count > 0) setColumns(count);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(gridElement);
    return () => observer.disconnect();
  }, [gridElement]);

  const toggleFollow = async (shop) => {
    const username = getShopUsername(shop);
    const key = username.toLowerCase();
    const current = followState[key] || { following: true };
    if (current.busy) return false;
    const next = !current.following;
    setFollowState((state) => ({
      ...state,
      [key]: { following: current.following, busy: true, error: "" },
    }));
    try {
      await setShopFollowing(username, next);
      setFollowState((state) => ({
        ...state,
        [key]: { following: next, busy: false, error: "" },
      }));
      return true;
    } catch (error) {
      const message = error.message || "Could not update. Try again.";
      setFollowState((state) => ({
        ...state,
        [key]: { following: current.following, busy: false, error: message },
      }));
      return message;
    }
  };

  const follow = {
    get: (username) => followState[String(username).toLowerCase()],
    toggle: (shop) => {
      const state = followState[getShopUsername(shop).toLowerCase()];
      if (state?.busy) return;
      if (state?.following ?? true) setConfirmShop(shop);
      else toggleFollow(shop);
    },
  };

  const resetRows = () => setRows(ROWS_PER_STEP);

  const retry = () => {
    setResource({ status: "loading" });
    setAttempt((value) => value + 1);
  };

  const shops = useMemo(() => resource.data?.shops || [], [resource.data]);
  const allProducts = useMemo(() => resource.data?.products || [], [resource.data]);
  const hasDates = allProducts.some((product) => addedAt(product) != null);

  const countFor = (username) =>
    allProducts.filter(
      (product) =>
        (username === "all" || getShopUsername(product.followedShop) === username) &&
        (hasDates ? isThisWeek(product) : true),
    ).length;

  const visibleShops = shops.filter((shop) =>
    [shopNameOf(shop), getShopUsername(shop), shop.categoryName]
      .some((value) => String(value || "").toLowerCase().includes(shopQuery.trim().toLowerCase())),
  );

  const products = useMemo(() => {
    const today = startOfToday();
    const list = allProducts.filter((product) => {
      if (activeShop !== "all" && getShopUsername(product.followedShop) !== activeShop) return false;
      if (filter === "today") return (addedAt(product) ?? 0) >= today;
      if (filter === "week") return isThisWeek(product);
      if (filter === "sale") return isOnSale(product);
      return true;
    });
    const newest = (a, b) =>
      (addedAt(b) ?? 0) - (addedAt(a) ?? 0) ||
      (Number(b.id) || 0) - (Number(a.id) || 0) ||
      a.feedOrder - b.feedOrder;
    return list.sort((a, b) => {
      if (sort === "price_asc") return (priceOf(a) || 0) - (priceOf(b) || 0) || newest(a, b);
      if (sort === "price_desc") return (priceOf(b) || 0) - (priceOf(a) || 0) || newest(a, b);
      return newest(a, b);
    });
  }, [allProducts, activeShop, filter, sort]);

  const visibleProducts = products.slice(0, rows * columns);
  const selectShop = (username) => {
    setActiveShop(username);
    resetRows();
  };
  const selectedShop = shops.find((shop) => getShopUsername(shop) === activeShop);
  const filters = [
    { id: "all", label: "All" },
    ...(hasDates
      ? [
          { id: "today", label: "Today" },
          { id: "week", label: "This week" },
        ]
      : []),
    { id: "sale", label: "On sale" },
  ];

  const ready = resource.status === "ready";
  const weekCount = countFor("all");
  const subtitle = !ready
    ? "Catching up with your favorite shops…"
    : !shops.length
      ? "Follow shops to build your personal feed."
      : hasDates
        ? `${weekCount} new ${weekCount === 1 ? "product" : "products"} this week from ${shops.length} ${shops.length === 1 ? "shop" : "shops"}`
        : `${allProducts.length} ${allProducts.length === 1 ? "product" : "products"} from ${shops.length} ${shops.length === 1 ? "shop" : "shops"}`;

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar} aria-label="Shops you follow">
        <div className={styles.sideHead}>
          <h2>Your shops</h2>
          {ready && <span>{resource.data.totalShops} following</span>}
        </div>
        <label className={styles.shopSearch}>
          <Icon name="search" size={16} />
          <span className={styles.srOnly}>Find a shop</span>
          <input
            type="search"
            placeholder="Find a shop"
            value={shopQuery}
            onChange={(event) => setShopQuery(event.target.value)}
            disabled={!ready || !shops.length}
          />
          {shopQuery && (
            <button type="button" onClick={() => setShopQuery("")} aria-label="Clear shop search">
              <Icon name="close" size={14} />
            </button>
          )}
        </label>

        {resource.status === "loading" ? (
          <SidebarSkeleton />
        ) : ready && shops.length ? (
          <ul className={styles.shopList}>
            {!shopQuery && (
              <li className={`${styles.shopRow} ${styles.allRow}${activeShop === "all" ? ` ${styles.shopActive}` : ""}`}>
                <button
                  type="button"
                  className={`${styles.shopItem} ${styles.allItem}`}
                  aria-pressed={activeShop === "all"}
                  onClick={() => selectShop("all")}
                >
                  <span className={styles.allIcon}>
                    <Icon name="grid" size={17} />
                  </span>
                  <span className={styles.shopText}>
                    <strong>All shops</strong>
                  </span>
                  <span className={styles.allCount}>
                    {weekCount} {hasDates ? "new" : "items"}
                  </span>
                </button>
              </li>
            )}
            {visibleShops.map((shop) => {
              const username = getShopUsername(shop);
              const count = countFor(username);
              const active = activeShop === username;
              return (
                <li
                  key={shop.shopId ?? username}
                  className={`${styles.shopRow}${active ? ` ${styles.shopActive}` : ""}`}
                >
                  <button
                    type="button"
                    className={styles.shopItem}
                    aria-pressed={active}
                    onClick={() => selectShop(active ? "all" : username)}
                  >
                    <span className={styles.avatarWrap}>
                      <ShopAvatar shop={shop} tint={shop.tint} />
                      {count > 0 && (
                        <span
                          className={styles.countBadge}
                          aria-label={`${count} ${hasDates ? "new products" : "products"}`}
                        >
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </span>
                    <span className={styles.shopText}>
                      <strong>{shopNameOf(shop)}</strong>
                      <small>{shop.categoryName || `@${username}`}</small>
                    </span>
                  </button>
                  <FollowButton shop={shop} follow={follow} compact />
                </li>
              );
            })}
            {!visibleShops.length && <li className={styles.noShop}>No shop matches “{shopQuery}”.</li>}
          </ul>
        ) : null}

        <Link href="/shop" className={styles.discover}>
          <Icon name="plus" size={14} strokeWidth={2.2} />
          Discover more shops
        </Link>
      </aside>

      <section className={styles.feed} aria-labelledby="following-title">
        <header className={styles.feedHead}>
          <h1 id="following-title">
            {selectedShop ? `Fresh from ${shopNameOf(selectedShop)}` : "Fresh from shops you follow"}
          </h1>
          <p>{subtitle}</p>
        </header>

        {ready && allProducts.length > 0 && (
          <div className={styles.toolbar}>
            <div className={styles.filters} role="group" aria-label="Filter products">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={filter === item.id ? styles.filterActive : ""}
                  aria-pressed={filter === item.id}
                  onClick={() => {
                    setFilter(item.id);
                    resetRows();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className={styles.sort}>
              <span>Sort</span>
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  resetRows();
                }}
              >
                <option value="newest">Newest first</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </label>
          </div>
        )}

        {resource.status === "loading" ? (
          <GridSkeleton />
        ) : resource.status === "error" ? (
          <StateCard kind="error" onRetry={retry} />
        ) : !shops.length ? (
          <StateCard kind="empty" />
        ) : !products.length ? (
          <div className={styles.noMatch}>
            <StateCard kind="noProducts" />
            {(filter !== "all" || activeShop !== "all") && (
              <button
                type="button"
                className={styles.resetButton}
                onClick={() => {
                  setFilter("all");
                  selectShop("all");
                }}
              >
                Show everything
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={styles.grid} ref={setGridElement}>
              {visibleProducts.map((product) => (
                <ProductCard
                  key={`${getShopUsername(product.followedShop)}-${product.id}`}
                  product={product}
                  accountShell={accountShell}
                  follow={follow}
                />
              ))}
            </div>
            <div className={styles.more}>
              <p>
                Showing {visibleProducts.length} of {products.length}{" "}
                {products.length === 1 ? "product" : "products"}
              </p>
              {visibleProducts.length < products.length && (
                <button
                  type="button"
                  className={styles.moreButton}
                  onClick={() => setRows((value) => value + ROWS_PER_STEP)}
                >
                  Show more
                  <Icon name="chevronDown" size={16} strokeWidth={2} />
                </button>
              )}
            </div>
          </>
        )}
      </section>
      {confirmShop && (
        <UnfollowDialog
          shop={confirmShop}
          onCancel={() => setConfirmShop(null)}
          onConfirm={() => toggleFollow(confirmShop)}
          onDone={() => setConfirmShop(null)}
        />
      )}
    </div>
  );
}

export default function Following({ accountShell = false }) {
  const session = useAccountSession();

  return (
    <main className={`${styles.page}${accountShell ? ` ${styles.accountPage}` : ""}`}>
      <div className={styles.shell}>
        {session.status === "authenticated" ? (
          <FollowingFeed key={session.sessionKey} accountShell={accountShell} />
        ) : session.status === "loading" ? (
          <div className={styles.layout}>
            <aside className={styles.sidebar}>
              <SidebarSkeleton />
            </aside>
            <section className={styles.feed}>
              <GridSkeleton />
            </section>
          </div>
        ) : (
          <StateCard kind="anonymous" />
        )}
      </div>
    </main>
  );
}
