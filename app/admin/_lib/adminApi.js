"use client";

import { useCallback, useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import { getErrorMessage } from "../../lib/catalog";
import { countDemo, getDemoCollection, getDemoDashboard, getDemoRecord, queryDemo } from "./demoData";

/**
 * Sample data is shown when an admin endpoint fails, so the dashboard can be
 * previewed before the backend exists. It is ON in development and OFF in
 * production builds unless NEXT_PUBLIC_ADMIN_DEMO=true. Set
 * NEXT_PUBLIC_ADMIN_DEMO=false to always use the real API in development.
 */
export const DEMO_ENABLED =
  process.env.NEXT_PUBLIC_ADMIN_DEMO === "true" ||
  (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_ADMIN_DEMO !== "false");

const id = (value) => encodeURIComponent(value);

export const ADMIN_API = {
  dashboard: API_ENDPOINTS.adminDashboard,
  badges: "/api/admin/badges",

  users: "/api/admin/users",
  userCounts: "/api/admin/users/counts",
  user: (userId) => `/api/admin/users/${id(userId)}`,
  userRole: (userId) => `/api/admin/users/${id(userId)}/role`,
  userEnabled: (userId) => `/api/admin/users/${id(userId)}/enabled`,

  shops: "/api/admin/shops",
  shopCounts: "/api/admin/shops/counts",
  shop: (shopId) => `/api/admin/shops/${id(shopId)}`,
  shopStatus: (shopId) => `/api/admin/shops/${id(shopId)}/status`,
  shopVerification: (shopId) => `/api/admin/shops/${id(shopId)}/verification`,

  products: "/api/admin/products",
  productCounts: "/api/admin/products/counts",
  product: (productId) => `/api/admin/products/${id(productId)}`,
  productVisibility: (productId) => `/api/admin/products/${id(productId)}/visibility`,
  productFeatured: (productId) => `/api/admin/products/${id(productId)}/featured`,

  orders: "/api/admin/orders",
  orderCounts: "/api/admin/orders/counts",
  order: (orderId) => `/api/admin/orders/${id(orderId)}`,
  orderStatus: (orderId) => `/api/admin/orders/${id(orderId)}/status`,
  orderPaymentStatus: (orderId) => `/api/admin/orders/${id(orderId)}/payment-status`,

  posts: "/api/admin/posts",
  postCounts: "/api/admin/posts/counts",
  post: (postId) => `/api/admin/posts/${id(postId)}`,
  postVisibility: (postId) => `/api/admin/posts/${id(postId)}/visibility`,
  postComment: (postId, commentId) => `/api/admin/posts/${id(postId)}/comments/${id(commentId)}`,

  reviews: "/api/admin/reviews",
  reviewCounts: "/api/admin/reviews/counts",
  review: (reviewId) => `/api/admin/reviews/${id(reviewId)}`,
  reviewVisibility: (reviewId) => `/api/admin/reviews/${id(reviewId)}/visibility`,

  reports: "/api/admin/reports",
  reportCounts: "/api/admin/reports/counts",
  report: (reportId) => `/api/admin/reports/${id(reportId)}`,

  categories: API_ENDPOINTS.adminCategories,
  category: (categoryId) => `${API_ENDPOINTS.adminCategories}/${id(categoryId)}`,
  subcategories: (categoryId) => `${API_ENDPOINTS.adminCategories}/${id(categoryId)}/subcategories`,

  auditLogs: "/api/admin/audit-logs",
  settings: "/api/admin/settings",
};

export const PAGE_SIZES = [10, 20, 50];

/* Endpoints that already failed this session go straight to sample data (path -> reason). */
const failedEndpoints = new Map();

export function retryAdminApi() {
  failedEndpoints.clear();
}

function endpointKey(endpoint) {
  return endpoint.split("?")[0];
}

/**
 * Like getErrorMessage, but also reads the `{ "error": "..." }` body that
 * CategoryExceptionHandler returns (apiRequest only looks at `message`).
 */
export function adminErrorMessage(error, fallback = "The API request failed.") {
  const body = error?.data;
  if (body && typeof body === "object" && !body.message && typeof body.error === "string" && body.error.trim()) {
    return body.error.trim();
  }
  return getErrorMessage(error, fallback);
}

export function describeApiFailure(error) {
  if (!error) return "";
  if (error.status === 404) return "This endpoint is not implemented yet (404).";
  if (error.status === 401 || error.status === 403) {
    return `The API refused the request (${error.status}). Sign in with an ADMIN account.`;
  }
  if (error.status === 0) return "The API server could not be reached.";
  return adminErrorMessage(error, "The API request failed.");
}

/**
 * Calls the real API, or — when sample data is enabled and the call fails —
 * returns `demo()` instead. Resolves to { data, source, error }.
 */
export async function requestWithDemo(endpoint, demo, options = {}) {
  const key = endpointKey(endpoint);
  if (DEMO_ENABLED && failedEndpoints.has(key)) {
    return { data: demo(), source: "demo", error: failedEndpoints.get(key) };
  }
  try {
    return { data: await apiRequest(endpoint, options), source: "api", error: "" };
  } catch (cause) {
    if (options.signal?.aborted) throw cause;
    if (!DEMO_ENABLED) throw cause;
    const reason = describeApiFailure(cause);
    failedEndpoints.set(key, reason);
    return { data: demo(), source: "demo", error: reason };
  }
}

export function toQueryString(query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "" || value === "ALL") continue;
    params.set(key, String(value));
  }
  return params.toString();
}

/* Accepts a Spring Page, a { items | results | data } wrapper, or a plain array. */
export function readPage(data, page = 0, size = 20) {
  if (Array.isArray(data)) {
    return {
      content: data.slice(page * size, page * size + size),
      number: page,
      size,
      totalElements: data.length,
      totalPages: Math.max(1, Math.ceil(data.length / size)),
    };
  }
  const content = [data?.content, data?.items, data?.results, data?.data].find(Array.isArray) || [];
  const totalElements = Number(data?.totalElements ?? data?.total ?? content.length);
  const pageSize = Number(data?.size ?? size);
  return {
    content,
    number: Number(data?.number ?? data?.page ?? page),
    size: pageSize,
    totalElements,
    totalPages: Number(data?.totalPages ?? Math.max(1, Math.ceil(totalElements / pageSize))),
  };
}

/**
 * Paginated, filterable admin list.
 * `config` must be a module-level constant: { endpoint, countsEndpoint?, collection, match, counts? }.
 */
export function useAdminList(config, query) {
  const queryKey = JSON.stringify(query);
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState({ key: null, page: null, counts: null, source: "api", error: "" });
  const requestKey = `${queryKey}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();
    const q = JSON.parse(queryKey);
    const { signal } = controller;

    const list = requestWithDemo(
      `${config.endpoint}?${toQueryString(q)}`,
      () => queryDemo(config.collection, q, config.match),
      { signal },
    );
    const counts = config.countsEndpoint
      ? requestWithDemo(config.countsEndpoint, () => countDemo(config.collection, config.counts), { signal })
        .catch(() => ({ data: null }))
      : Promise.resolve({ data: null });

    Promise.all([list, counts])
      .then(([listResult, countResult]) => {
        if (signal.aborted) return;
        setState({
          key: requestKey,
          page: readPage(listResult.data, q.page, q.size),
          counts: countResult.data,
          source: listResult.source,
          error: listResult.error,
        });
      })
      .catch((cause) => {
        if (signal.aborted) return;
        setState({ key: requestKey, page: null, counts: null, source: "api", error: adminErrorMessage(cause, "Could not load this list.") });
      });

    return () => controller.abort();
  }, [config, queryKey, requestKey]);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  return {
    page: state.page,
    rows: state.page?.content || [],
    counts: state.counts,
    source: state.source,
    error: state.error,
    isLoading: state.key === null,
    isRefreshing: state.key !== null && state.key !== requestKey,
    failed: state.key !== null && state.page === null,
    reload,
  };
}

/**
 * One record for a details drawer. Falls back to the list row (`initial`)
 * while loading or when the detail endpoint is missing.
 */
export function useAdminRecord({ endpoint, collection, recordId, source, initial }) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: "" });
  const requestKey = recordId == null ? null : `${source}|${endpoint}|${reloadToken}`;

  useEffect(() => {
    if (requestKey === null) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    const load = source === "demo"
      ? Promise.resolve({ data: getDemoRecord(collection, recordId), error: "" })
      : apiRequest(endpoint, { signal })
        .then((data) => ({ data, error: "" }))
        .catch((cause) => ({ data: null, error: describeApiFailure(cause) }));
    load.then((result) => {
      if (!signal.aborted) setState({ key: requestKey, ...result });
    });
    return () => controller.abort();
  }, [collection, endpoint, recordId, requestKey, source]);

  const current = state.key === requestKey;
  return {
    record: (current && state.data) || initial || null,
    isLoading: requestKey !== null && !current,
    error: current ? state.error : "",
    reload: () => setReloadToken((value) => value + 1),
  };
}

/** Dashboard summary for a time range ("7d" | "30d" | "90d" | "12m"). */
export function useAdminDashboard(range) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState({ key: null, data: null, source: "api", error: "" });
  const requestKey = `${range}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    requestWithDemo(`${ADMIN_API.dashboard}?range=${encodeURIComponent(range)}`, () => getDemoDashboard(range), { signal })
      .then((result) => {
        if (!signal.aborted) setState({ key: requestKey, ...result });
      })
      .catch((cause) => {
        if (!signal.aborted) setState({ key: requestKey, data: null, source: "api", error: adminErrorMessage(cause, "Could not load the dashboard.") });
      });
    return () => controller.abort();
  }, [range, requestKey]);

  return {
    data: state.data,
    source: state.source,
    error: state.error,
    isLoading: state.key === null,
    isRefreshing: state.key !== null && state.key !== requestKey,
    reload: () => setReloadToken((value) => value + 1),
  };
}

/** Sidebar counters: pending shop applications and open reports. Refreshes when `refreshKey` changes. */
export function useAdminBadges(enabled, refreshKey) {
  const [badges, setBadges] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    requestWithDemo(ADMIN_API.badges, () => ({
      pendingShops: getDemoCollection("shops").filter((shop) => shop.status === "PENDING").length,
      openReports: getDemoCollection("reports").filter((report) => report.status === "OPEN").length,
    }), { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setBadges(result.data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [enabled, refreshKey]);
  return badges;
}

/*
 * ===========================================================================
 * BACKEND API CONTRACT — everything the admin panel needs from Spring Boot
 * ===========================================================================
 * Full request/response JSON for every endpoint: admin-api.md (project root).
 * Entity fields the backend still has to add:      entity.md  (project root).
 * Field names follow the JPA entities in com.example.ShopFlare.Entity.
 *
 * Conventions (apply to every endpoint below)
 * -------------------------------------------
 * - Base URL: NEXT_PUBLIC_API_BASE_URL (see app/lib/api.js).
 * - Auth: every /api/admin/** route requires `Authorization: Bearer <jwt>` and
 *   the ADMIN authority. The JWT "authorities" claim has no "ROLE_" prefix
 *   (SecurityConfig sets setAuthorityPrefix("")), so use
 *   `.requestMatchers("/api/admin/**").hasAuthority("ADMIN")` or
 *   `@PreAuthorize("hasAuthority('ADMIN')")` like CategoryController does —
 *   NOT hasRole("ADMIN"). Return 401 without a token and 403 for non-admins.
 * - Lists use Spring pagination: `?page=0&size=20&sort=createdAt,desc&search=...`
 *   (zero-based page) and return a Spring Page:
 *     { "content": [...], "number": 0, "size": 20, "totalElements": 184, "totalPages": 10 }
 *   Filters whose value is "ALL" or empty are omitted by the frontend.
 * - `/counts` endpoints return a map of tab value -> count, including "ALL".
 * - Errors: non-2xx with { "message": "Human readable reason" }, or
 *   { "message": "...", "errors": { "field": "message" } } for validation (400).
 * - Dates: LocalDateTime / Instant serialised as ISO-8601 strings.
 *   Money: BigDecimal serialised as a JSON number.
 * - Relations are flattened: Products.shop -> shopId, shopName, shopUsername;
 *   Orders.user -> userId, username (null for guest checkout); etc.
 * - Every mutating admin call writes an AdminAuditLog row.
 *
 * Endpoint index                                    (frontend file)
 * --------------                                    ---------------
 * Shell
 *   GET    /api/admin/badges                                 _components/AdminShell.js
 * Overview
 *   GET    /api/admin/dashboard?range=7d|30d|90d|12m         admin.js
 * Users  (User: username, email, enabled, roles)
 *   GET    /api/admin/users?page&size&sort&search&role&enabled           users/users.js
 *   GET    /api/admin/users/counts
 *   GET    /api/admin/users/{id}
 *   PATCH  /api/admin/users/{id}/role                         { "role": "USER|SHOP|ADMIN" }
 *   PATCH  /api/admin/users/{id}/enabled                      { "enabled": false, "reason": "" }
 *   DELETE /api/admin/users/{id}
 * Shops  (Shop: shopname, verified + new status)
 *   GET    /api/admin/shops?page&size&sort&search&status&verified        shops/shops.js
 *   GET    /api/admin/shops/counts
 *   GET    /api/admin/shops/{id}
 *   PATCH  /api/admin/shops/{id}/status                       { "status": "APPROVED|REJECTED|SUSPENDED", "reason": "" }
 *   PATCH  /api/admin/shops/{id}/verification                 { "verified": true }
 *   DELETE /api/admin/shops/{id}
 * Products  (Products: status = ProductStatus, + featured, hidden)
 *   GET    /api/admin/products?page&size&sort&search&status&hidden&featured&stock&categoryId   products/products.js
 *   GET    /api/admin/products/counts
 *   GET    /api/admin/products/{id}
 *   PATCH  /api/admin/products/{id}/visibility                { "hidden": true, "reason": "" }
 *   PATCH  /api/admin/products/{id}/featured                  { "featured": true }
 *   DELETE /api/admin/products/{id}
 * Orders  (Orders + OrderItem; status/paymentStatus are Strings today)
 *   GET    /api/admin/orders?page&size&sort&search&status&paymentStatus&paymentMethod   orders/orders.js
 *   GET    /api/admin/orders/counts
 *   GET    /api/admin/orders/{id}
 *   PATCH  /api/admin/orders/{id}/status                      { "status": "CONFIRMED", "note": "" }
 *   PATCH  /api/admin/orders/{id}/payment-status              { "paymentStatus": "PAID|UNPAID|REFUNDED", "note": "" }
 * Community posts  (Post + PostComment, + hidden)
 *   GET    /api/admin/posts?page&size&sort&search&hidden&reported&postType   posts/posts.js
 *   GET    /api/admin/posts/counts
 *   GET    /api/admin/posts/{id}                              (includes comments + replies)
 *   PATCH  /api/admin/posts/{id}/visibility                   { "hidden": true, "reason": "" }
 *   DELETE /api/admin/posts/{id}
 *   DELETE /api/admin/posts/{postId}/comments/{commentId}
 * Reviews  (Review, + createdAt, hidden)
 *   GET    /api/admin/reviews?page&size&sort&search&hidden&reported&rating  reviews/reviews.js
 *   GET    /api/admin/reviews/counts
 *   PATCH  /api/admin/reviews/{id}/visibility                 { "hidden": true, "reason": "" }
 *   DELETE /api/admin/reviews/{id}
 * Reports  (new Report entity)
 *   GET    /api/admin/reports?page&size&sort&search&status&targetType      reports/reports.js
 *   GET    /api/admin/reports/counts
 *   GET    /api/admin/reports/{id}
 *   PATCH  /api/admin/reports/{id}                            { "status": "RESOLVED|DISMISSED", "action": "NONE|REMOVE_CONTENT|SUSPEND_OWNER", "note": "" }
 *   POST   /api/reports            (USER-FACING, any signed-in user — feeds the queue)
 * Categories  (ALREADY EXIST in CategoryController)
 *   GET    /api/categories, GET /api/categories/{id}/subcategories        categories/categoryManagement.js
 *   POST   /api/admin/categories                              { "name": "Shoes" }
 *   POST   /api/admin/categories/{parentId}/subcategories     { "name": "Sneakers" }
 *   PUT    /api/admin/categories/{id}                         { "name": "Shoes", "parentId": null }
 *   DELETE /api/admin/categories/{id}
 * Activity log  (new AdminAuditLog entity)
 *   GET    /api/admin/audit-logs?page&size&sort&search&action             activity/activity.js
 * Settings  (new PlatformSettings entity)
 *   GET    /api/admin/settings                                settings/settings.js
 *   PUT    /api/admin/settings
 *   GET    /api/settings/public    (PUBLIC — so checkout can stop hard-coding shipping)
 */
