import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getProductImage } from "../lib/catalog";

export function getOrderItemImage(item) {
  const candidates = [
    item?.productImage,
    item?.productImageUrl,
    item?.imageUrl,
    getProductImage(item),
    item?.product?.imageUrl,
    getProductImage(item?.product),
  ];

  for (const candidate of candidates) {
    const source = typeof candidate === "string"
      ? candidate
      : candidate?.url || candidate?.imageUrl || candidate?.src;
    if (typeof source === "string" && source.trim()) return source.trim();
  }
  return "";
}

// Older orders may only store the product ID, name, price, and quantity.
// Fetch only the missing images; retain the original purchase information.
export async function loadOrderItemImages(order, request = apiRequest, signal) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const imageRequests = new Map();

  const nextItems = await Promise.all(items.map(async (item) => {
    const productId = item.productId ?? item.product?.id;
    if (getOrderItemImage(item) || productId == null) return item;

    const key = String(productId);
    if (!imageRequests.has(key)) {
      imageRequests.set(key, request(
        `${API_ENDPOINTS.productDetails}/${encodeURIComponent(key)}`,
        { signal },
      ).then((data) => getOrderItemImage(data?.product || data)).catch(() => ""));
    }

    const image = await imageRequests.get(key);
    return image ? { ...item, productImage: image } : item;
  }));

  return { ...order, items: nextItems };
}
