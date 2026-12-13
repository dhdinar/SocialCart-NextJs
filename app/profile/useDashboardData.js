"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getStoredCart } from "../shopData";
import { readAccount, readOrderList, readList } from "./dashboardData";
import { FOLLOW_CHANGE_EVENT, getFollowedShops, getShopFollowersCount, getShopUsername } from "../lib/shopFollows";

async function loadCart(signal) {
  try {
    const data = await apiRequest(API_ENDPOINTS.cart, { signal });
    return { items: readList(data, ["items", "cart"]), local: false };
  } catch (error) {
    if (signal.aborted || error.status === 401) throw error;
    const items = getStoredCart();
    return { items: Array.isArray(items) ? items : [], local: true };
  }
}

const accountLoader = async (signal) => readAccount(
  await apiRequest(API_ENDPOINTS.user, { signal }),
);

const resourceLoaders = {
  buyer: {
    account: accountLoader,
    orders: async (signal) => readList(await apiRequest(API_ENDPOINTS.myOrders, { signal }), ["orders"]),
    saved: async (signal) => readList(await apiRequest(API_ENDPOINTS.saved, { signal }), ["products", "items"]),
    following: async (signal) => getFollowedShops({ size: 1, signal }),
    cart: loadCart,
  },
  seller: {
    account: accountLoader,
    shop: async (signal) => readAccount(await apiRequest(API_ENDPOINTS.myShop, { signal }), "shop"),
    seller: async (signal) => readAccount(await apiRequest(API_ENDPOINTS.sellerDashboard, { signal }), "dashboard"),
    orders: async (signal) => readOrderList(await apiRequest(API_ENDPOINTS.sellerOrders, { signal })),
    followers: async (signal) => {
      const shop = readAccount(await apiRequest(API_ENDPOINTS.myShop, { signal }), "shop");
      if (shop.followersCount != null) return { followersCount: shop.followersCount };
      const username = getShopUsername(shop);
      if (!username) throw new Error("Your shop username is unavailable.");
      return getShopFollowersCount(username, { signal });
    },
    products: async (signal) => readList(await apiRequest(API_ENDPOINTS.sellerProducts, { signal }), ["products"]),
  },
};

export default function useDashboardData(mode) {
  const loaders = resourceLoaders[mode];
  const [resources, setResources] = useState(() => Object.fromEntries(
    Object.keys(loaders).map((key) => [key, { status: "loading", data: null }]),
  ));
  const [updatedAt, setUpdatedAt] = useState(null);
  const mounted = useRef(false);
  const controllers = useRef(new Map());

  const reload = useCallback(async (key) => {
    if (!loaders[key] || !mounted.current) return;
    controllers.current.get(key)?.abort();
    const controller = new AbortController();
    controllers.current.set(key, controller);
    setResources((current) => ({ ...current, [key]: { status: "loading", data: null } }));

    try {
      const data = await loaders[key](controller.signal);
      if (mounted.current && controllers.current.get(key) === controller) {
        setResources((current) => ({ ...current, [key]: { status: "ready", data } }));
      }
    } catch (error) {
      if (mounted.current && !controller.signal.aborted && controllers.current.get(key) === controller) {
        setResources((current) => ({ ...current, [key]: { status: "error", data: null, error } }));
      }
    } finally {
      if (mounted.current && controllers.current.get(key) === controller) {
        controllers.current.delete(key);
        setUpdatedAt(new Date());
      }
    }
  }, [loaders]);

  // Replace a resource with data the caller already has (e.g. a PUT response).
  const setResourceData = useCallback((key, data) => {
    controllers.current.get(key)?.abort();
    controllers.current.delete(key);
    setResources((current) => ({ ...current, [key]: { status: "ready", data } }));
  }, []);

  const refresh = useCallback(() => {
    Object.keys(loaders).forEach((key) => { void reload(key); });
  }, [loaders, reload]);

  useEffect(() => {
    mounted.current = true;
    refresh();
    const pending = controllers.current;
    return () => {
      mounted.current = false;
      pending.forEach((controller) => controller.abort());
      pending.clear();
    };
  }, [refresh]);

  useEffect(() => {
    const updateFollows = () => { void reload(mode === "buyer" ? "following" : "followers"); };
    window.addEventListener(FOLLOW_CHANGE_EVENT, updateFollows);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, updateFollows);
  }, [mode, reload]);

  useEffect(() => {
    if (mode !== "buyer") return;
    const updateCart = () => {
      const items = getStoredCart();
      if (!Array.isArray(items)) return;
      controllers.current.get("cart")?.abort();
      controllers.current.delete("cart");
      setResources((current) => ({ ...current, cart: { status: "ready", data: { items, local: true } } }));
    };
    window.addEventListener("cart-change", updateCart);
    return () => window.removeEventListener("cart-change", updateCart);
  }, [mode]);

  return {
    resources,
    reload,
    refresh,
    setResourceData,
    updatedAt,
    isLoading: Object.values(resources).some((resource) => resource.status === "loading"),
    sessionExpired: Object.values(resources).some((resource) => resource.error?.status === 401),
  };
}
