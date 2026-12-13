"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getErrorMessage } from "../lib/catalog";
import { ItemImage, formatMoney } from "../orders/orderUi";
import { formatCount, getMonthlyOrderSummary, readList, readOrderList } from "../profile/dashboardData";
import { FOLLOW_CHANGE_EVENT } from "../lib/shopFollows";
import "../commerce.css";
import "./seller.css";

const LOW_STOCK = 5;

const filters = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "low", label: "Low stock" },
  { key: "out", label: "Out of stock" },
  { key: "hidden", label: "Hidden" },
];

function productState(product) {
  const stock = Number(product.stockQuantity) || 0;
  if (product.hidden) return { key: "hidden", label: "Hidden by admin", tone: "red" };
  if (stock <= 0 || product.status === "OUT_OF_STOCK") return { key: "out", label: "Out of stock", tone: "red" };
  if (product.status && product.status !== "ACTIVE") return { key: "inactive", label: product.status.charAt(0) + product.status.slice(1).toLowerCase(), tone: "amber" };
  if (stock <= LOW_STOCK) return { key: "low", label: `Low stock · ${stock}`, tone: "amber" };
  return { key: "live", label: "Live", tone: "green" };
}

function useResource(load) {
  const [state, setState] = useState({ status: "loading", data: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((data) => setState({ status: "ready", data, error: "" }))
      .catch((cause) => {
        if (!controller.signal.aborted) setState({ status: "error", data: null, error: getErrorMessage(cause, "Could not load this section.") });
      });
    return () => controller.abort();
  }, [attempt, load]);
  const retry = useCallback(() => {
    setState((current) => ({ ...current, status: "loading", error: "" }));
    setAttempt((value) => value + 1);
  }, []);
  return [state, retry, setState];
}

const loadDashboard = async (signal) => {
  const data = await apiRequest(API_ENDPOINTS.sellerDashboard, { signal });
  return data?.dashboard || data || {};
};
const loadOrders = async (signal) => readOrderList(await apiRequest(API_ENDPOINTS.sellerOrders, { signal }));
const loadProducts = async (signal) => readList(await apiRequest(API_ENDPOINTS.sellerProducts, { signal }), ["products"]);

function Stat({ label, value, hint, resource }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{resource.status === "ready" ? value : resource.status === "error" ? "—" : "…"}</strong>
      {hint && resource.status === "ready" && <small className="seller-stat-hint">{hint}</small>}
    </div>
  );
}

function SectionError({ resource, onRetry }) {
  if (resource.status !== "error") return null;
  return (
    <p className="form-error" role="alert">
      {resource.error} <button type="button" className="seller-link-button" onClick={onRetry}>Try again</button>
    </p>
  );
}

export default function Seller() {
  const [dashboard, retryDashboard] = useResource(loadDashboard);
  const [orders, retryOrders] = useResource(loadOrders);
  const [products, retryProducts, setProducts] = useResource(loadProducts);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    window.addEventListener(FOLLOW_CHANGE_EVENT, retryDashboard);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, retryDashboard);
  }, [retryDashboard]);

  const stats = dashboard.data || {};
  const monthly = getMonthlyOrderSummary(orders.data || []);
  const productList = useMemo(() => products.data || [], [products.data]);

  const counts = useMemo(() => {
    const result = { all: productList.length, live: 0, low: 0, out: 0, hidden: 0 };
    for (const product of productList) {
      const key = productState(product).key;
      if (key in result) result[key] += 1;
    }
    return result;
  }, [productList]);

  const visibleProducts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return productList.filter((product) => {
      if (filter !== "all" && productState(product).key !== filter) return false;
      if (!needle) return true;
      return [product.name, product.category].some((value) => String(value || "").toLowerCase().includes(needle));
    });
  }, [productList, filter, query]);

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setActionError("");
    setDeletingId(product.id);
    try {
      await apiRequest(API_ENDPOINTS.productById(product.id), { method: "DELETE" });
      setProducts((current) => ({ ...current, data: (current.data || []).filter((item) => item.id !== product.id) }));
      retryDashboard();
    } catch (cause) {
      setActionError(cause.status === 409 || cause.status === 400
        ? `Could not delete "${product.name}". Products with orders or reviews cannot be removed; set its stock to 0 instead.`
        : getErrorMessage(cause, "Could not delete product."));
    } finally {
      setDeletingId(null);
    }
  };

  const topProducts = Array.isArray(stats.topProducts) ? stats.topProducts : [];
  const maxUnits = Math.max(1, ...topProducts.map((product) => Number(product.unitsSold) || 0));

  return (
    <main className="commerce-page seller-analytics-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Shop analytics</p>
            <h1>Your shop at a glance</h1>
            <p>{dashboard.status === "ready" ? stats.message : "Sales, orders and inventory in one place."}</p>
          </div>
          <Link href="/authentication/shop/product" className="commerce-button">+ Add product</Link>
        </div>

        {dashboard.status === "ready" && stats.shopStatus && stats.shopStatus !== "APPROVED" && (
          <p className="seller-notice" role="status">
            Your shop is {stats.shopStatus.toLowerCase()}. Your products are hidden from the marketplace until it is approved.
          </p>
        )}

        <SectionError resource={dashboard} onRetry={retryDashboard} />
        <div className="simple-grid seller-analytics">
          <Stat label="Total revenue" value={formatMoney(stats.sales)} resource={dashboard} hint="Excludes cancelled orders" />
          <Stat label="Total orders" value={formatCount(stats.orders)} resource={dashboard}
            hint={stats.openOrders ? `${formatCount(stats.openOrders)} open` : "None open"} />
          <Stat label="This month" value={formatMoney(monthly.revenue)} resource={orders}
            hint={`${formatCount(monthly.count)} orders`} />
          <Stat label="Followers" value={formatCount(stats.followers)} resource={dashboard} />
          <Stat label="Rating" value={stats.averageRating != null ? `${stats.averageRating} ★` : "—"} resource={dashboard}
            hint={`${formatCount(stats.reviewCount ?? 0)} reviews`} />
        </div>
        <SectionError resource={orders} onRetry={retryOrders} />

        <div className="seller-panels">
          <section className="dashboard-card">
            <div className="section-heading">
              <h2>Best sellers</h2>
              <Link href="/seller/orders" className="commerce-button light">Customer orders</Link>
            </div>
            {dashboard.status === "loading" ? <p>Loading…</p> : topProducts.length === 0 ? (
              <p>No sales yet. Your best-selling products will show up here.</p>
            ) : (
              <ol className="seller-top-list">
                {topProducts.map((product) => (
                  <li key={product.id}>
                    <ItemImage item={product} />
                    <div>
                      <Link href={`/shop/product/${encodeURIComponent(product.id)}`}><strong>{product.name}</strong></Link>
                      <span className="seller-bar" aria-hidden="true">
                        <span style={{ width: `${Math.round((Number(product.unitsSold) / maxUnits) * 100)}%` }} />
                      </span>
                      <small>{formatCount(product.unitsSold)} sold · {formatMoney(product.revenue)}</small>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="dashboard-card">
            <h2>Inventory health</h2>
            <dl className="seller-health">
              <div><dt>Live</dt><dd>{dashboard.status === "ready" ? formatCount(stats.activeProducts) : "…"}</dd></div>
              <div className="is-amber"><dt>Low stock (≤{LOW_STOCK})</dt><dd>{dashboard.status === "ready" ? formatCount(stats.lowStockProducts) : "…"}</dd></div>
              <div className="is-red"><dt>Out of stock</dt><dd>{dashboard.status === "ready" ? formatCount(stats.outOfStockProducts) : "…"}</dd></div>
              <div className="is-red"><dt>Hidden by admin</dt><dd>{dashboard.status === "ready" ? formatCount(stats.hiddenProducts) : "…"}</dd></div>
            </dl>
            <div className="seller-quick-links">
              <Link href="/social/create" className="commerce-button light">Create a shop post</Link>
              <Link href="/seller/ai" className="commerce-button light">Ask the AI copilot</Link>
            </div>
          </section>
        </div>

        <section className="dashboard-card seller-products-card">
          <div className="section-heading">
            <h2>Your products</h2>
            <input type="search" className="seller-search" placeholder="Search name or category" value={query}
              onChange={(event) => setQuery(event.target.value)} aria-label="Search your products" />
          </div>
          <div className="seller-filters" role="tablist" aria-label="Filter products">
            {filters.map(({ key, label }) => (
              <button type="button" role="tab" key={key} aria-selected={filter === key}
                className={filter === key ? "is-active" : ""} onClick={() => setFilter(key)}>
                {label} <span>{counts[key]}</span>
              </button>
            ))}
          </div>
          <SectionError resource={products} onRetry={retryProducts} />
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
          {products.status === "loading" ? <p>Loading products…</p>
            : products.status === "ready" && productList.length === 0 ? (
              <p>No products yet. <Link href="/authentication/shop/product">Add your first product</Link>.</p>
            ) : products.status === "ready" && visibleProducts.length === 0 ? (
              <p>No products match this view.</p>
            ) : (
              <div className="seller-product-list">
                {visibleProducts.map((product) => {
                  const state = productState(product);
                  const hasDiscount = product.discountPrice != null && Number(product.discountPrice) < Number(product.price);
                  return (
                    <div className="seller-product-row" key={product.id}>
                      <ItemImage item={product} />
                      <div className="seller-product-info">
                        <strong>{product.name}</strong>
                        <span>
                          {hasDiscount ? <>{formatMoney(product.discountPrice)} <del>{formatMoney(product.price)}</del></> : formatMoney(product.price)}
                          {" · "}{formatCount(product.stockQuantity ?? 0)} in stock
                          {product.category && <> · {product.category}</>}
                          {" · "}{formatCount(product.unitsSold ?? 0)} sold
                        </span>
                        <em className={`seller-badge is-${state.tone}`} title={product.hiddenReason || undefined}>{state.label}</em>
                      </div>
                      <div className="seller-product-actions">
                        {!product.hidden && <Link href={`/shop/product/${encodeURIComponent(product.id)}`} className="commerce-button light">View</Link>}
                        <Link href={`/authentication/shop/product?id=${encodeURIComponent(product.id)}`} className="commerce-button light">Edit</Link>
                        <button type="button" className="commerce-button danger-button" disabled={deletingId === product.id}
                          onClick={() => deleteProduct(product)}>{deletingId === product.id ? "Deleting…" : "Delete"}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </section>
      </div>
    </main>
  );
}

/*
GET /api/seller/dashboard → { sales, orders, openOrders, followers, activeProducts, lowStockProducts,
  outOfStockProducts, hiddenProducts, averageRating, reviewCount, shopStatus, message, topProducts[] }
GET /api/seller/products  → [{ id, name, price, discountPrice, stockQuantity, status, hidden, image, unitsSold, revenue, … }]
*/
