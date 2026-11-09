import { API_ENDPOINTS, apiRequest } from "../lib/api";

function shopName(record) {
  const candidates = [record?.shopName, record?.shop, record?.product?.shopName, record?.product?.shop];
  for (const candidate of candidates) {
    const name = typeof candidate === "string"
      ? candidate
      : candidate?.shopname || candidate?.shopName || candidate?.name;
    if (typeof name === "string" && name.trim()) return name.trim();
  }
  return "";
}

export function getOrderShopNames(order) {
  const names = [
    shopName(order),
    ...(Array.isArray(order?.shops) ? order.shops.map((shop) => shopName({ shop })) : []),
    ...(Array.isArray(order?.items) ? order.items.map(shopName) : []),
  ];
  const unique = new Map();
  for (const name of names) {
    if (name && !unique.has(name.toLowerCase())) unique.set(name.toLowerCase(), name);
  }
  return [...unique.values()];
}

export async function loadOrderShops(orders, request = apiRequest, signal) {
  const requests = new Map();
  return Promise.all(orders.map(async (order) => {
    if (shopName(order) || (Array.isArray(order.shops) && order.shops.length)) return order;
    const items = Array.isArray(order.items) ? order.items : [];
    const nextItems = await Promise.all(items.map(async (item) => {
      const productId = item.productId ?? item.product?.id;
      if (shopName(item) || productId == null) return item;

      const key = String(productId);
      if (!requests.has(key)) {
        requests.set(key, request(
          `${API_ENDPOINTS.productDetails}/${encodeURIComponent(key)}`,
          { signal },
        ).then((data) => shopName(data?.product || data)).catch(() => ""));
      }
      const name = await requests.get(key);
      return name ? { ...item, shopName: name } : item;
    }));
    return { ...order, items: nextItems };
  }));
}
