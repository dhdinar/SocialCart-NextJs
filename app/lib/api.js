export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://socialcart-api.dhdinar.site";

export const API_ENDPOINTS = {
  aiChat: "/api/ai/chat",
  aiConversations: "/api/ai/conversations",
  aiConversation: (id) => `/api/ai/conversations/${encodeURIComponent(id)}`,
  login: "/auth/login",
  register: "/auth/register",
  shopRegister: "/auth/shop",
  user: "/api/user",
  userPassword: "/api/user/password",
  publicUser: (username) => `/api/users/${encodeURIComponent(username)}`,
  userPosts: (username) => `/api/users/${encodeURIComponent(username)}/posts`,
  userFollowing: (username) => `/api/users/${encodeURIComponent(username)}/following`,
  shops: "/api/shops",
  myShop: "/api/shops/me",
  products: "/api/product",
  storefrontHome: "/api/storefront/home",
  productDetails: "/shop",
  feed: "/api/feed",
  posts: "/api/posts",
  post: (id) => `/api/posts/${encodeURIComponent(id)}`,
  postLike: (id) => `/api/posts/${encodeURIComponent(id)}/like`,
  postSave: (id) => `/api/posts/${encodeURIComponent(id)}/save`,
  postComments: (id) => `/api/posts/${encodeURIComponent(id)}/comments`,
  postComment: (postId, commentId) =>
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
  postCommentReplies: (postId, commentId) =>
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/replies`,
  postProducts: (id) => `/api/posts/${encodeURIComponent(id)}/products`,
  productById: (id) => `/api/product/${encodeURIComponent(id)}`,
  following: "/api/follows/my-shops",
  followShop: (username) => `/api/shops/${encodeURIComponent(username)}/follow`,
  shopFollowStatus: (username) => `/api/shops/${encodeURIComponent(username)}/follow/status`,
  shopFollowersCount: (username) => `/api/shops/${encodeURIComponent(username)}/followers/count`,
  shopFollowers: (username) => `/api/shops/${encodeURIComponent(username)}/followers`,
  saved: "/api/saved",
  savedProduct: (id) => `/api/saved/products/${encodeURIComponent(id)}`,
  recommendedPosts: "/api/recommendations/posts",
  recommendedProducts: "/api/recommendations/products",
  similarProducts: (id) => `/api/recommendations/products/${encodeURIComponent(id)}/similar`,
  cart: "/api/cart",
  orders: "/api/orders",
  myOrders: "/api/orders/my",
  orderDetails: (id) => `/api/orders/${id}`,
  trackOrder: "/api/orders/track",
  reviews: "/api/reviews",
  sellerDashboard: "/api/seller/dashboard",
  sellerOrders: "/api/seller/orders",
  sellerProducts: "/api/seller/products",
  sellerOrderDetails: (id) => `/api/seller/orders/${encodeURIComponent(id)}`,
  sellerOrderStatus: (id) => `/api/seller/orders/${encodeURIComponent(id)}/status`,
  adminDashboard: "/api/admin/dashboard",
  productCreate: "/api/product",
  categories: "/api/categories",
  adminCategories: "/api/admin/categories",
};

export function getToken() {
  if (typeof window === "undefined") return "";
  return (
    window.localStorage.getItem("jwt") ||
    window.sessionStorage.getItem("jwt") ||
    ""
  );
}

export async function apiRequest(endpoint, options = {}) {
  const { skipAuth = false, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers || {});
  if (
    requestOptions.body &&
    !(typeof FormData !== "undefined" && requestOptions.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const token = getToken();
  if (token && !skipAuth) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...requestOptions,
      headers,
    });
  } catch (cause) {
    const error = new Error(`Cannot connect to API server (${API_BASE_URL})`, {
      cause,
    });
    error.status = 0;
    error.code = "API_UNAVAILABLE";
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const responseMessage =
      typeof data === "string" ? data.trim() : data?.message;
    const error = new Error(
      responseMessage || `Request failed (${response.status})`,
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
