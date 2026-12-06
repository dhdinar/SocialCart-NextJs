export const products = [
  {
    id: "morrow-ceramic",
    name: "Morrow ceramic set",
    shop: "Morrow House",
    category: "Home",
    price: 48,
    rating: 4.9,
    reviews: 32,
    image:
      "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=900&q=85",
    description:
      "A calm, handmade ceramic set for slow breakfasts and everyday rituals.",
  },
  {
    id: "linen-desk",
    name: "Linen desk collection",
    shop: "The Green Edit",
    category: "Workspace",
    price: 32,
    rating: 4.8,
    reviews: 18,
    image:
      "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=900&q=85",
    description:
      "Soft linen details that make your desk feel considered and comfortable.",
  },
  {
    id: "everyday-tote",
    name: "Everyday canvas tote",
    shop: "Onda Goods",
    category: "Accessories",
    price: 26,
    rating: 4.7,
    reviews: 41,
    image:
      "https://images.unsplash.com/photo-1544816155-12df9643f363?w=900&q=85",
    description:
      "A durable, roomy tote made for markets, commutes, and everything between.",
  },
  {
    id: "studio-candle",
    name: "Studio morning candle",
    shop: "Soft Studio",
    category: "Wellness",
    price: 24,
    rating: 4.9,
    reviews: 27,
    image:
      "https://images.unsplash.com/photo-1602874801006-e26c6d8f3c3f?w=900&q=85",
    description:
      "Notes of cedar, bergamot, and warm paper in a small-batch soy candle.",
  },
  {
    id: "stone-vase",
    name: "Stone form vase",
    shop: "North & Form",
    category: "Home",
    price: 58,
    rating: 4.6,
    reviews: 12,
    image:
      "https://images.unsplash.com/photo-1581783898377-1c85bf937427?w=900&q=85",
    description: "A sculptural stoneware vase with a tactile matte finish.",
  },
  {
    id: "cotton-shirt",
    name: "Relaxed cotton shirt",
    shop: "Soft Studio",
    category: "Slow fashion",
    price: 64,
    rating: 4.8,
    reviews: 23,
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=85",
    description: "An easy, breathable cotton shirt cut for everyday movement.",
  },
];

export function findProduct(id) {
  return products.find((product) => product.id === id);
}

export function getStoredCart() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem("socialcart-cart") || "[]");
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  window.localStorage.setItem("socialcart-cart", JSON.stringify(cart));
  window.localStorage.setItem(
    "socialcart-cart-count",
    String(cart.reduce((total, item) => total + item.quantity, 0)),
  );
  window.dispatchEvent(new Event("cart-change"));
}
