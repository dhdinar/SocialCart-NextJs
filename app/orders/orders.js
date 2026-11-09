"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import useAccountSession from "../components/account/useAccountSession";
import { OrderIcon, OrderLoading, StatusBadge, formatMoney, formatOrderDate, getOrderStatus, getOrderItems, itemQuantity } from "./orderUi";
import { getOrderShopNames, loadOrderShops } from "./orderShops";
import "./orders.css";

const filters = [
  { id: "all", label: "All orders" },
  { id: "active", label: "In delivery" },
  { id: "delivered", label: "Delivered" },
  { id: "closed", label: "Cancelled / Returns" },
];

export default function Orders({ accountShell = false }) {
  const session = useAccountSession();
  const isSeller = session.identity?.role === "SHOP";

  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // Guest order tracker state
  const [showTracker, setShowTracker] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    apiRequest(API_ENDPOINTS.myOrders, { signal: controller.signal })
      .then(async (data) => {
        if (!active) return;
        const nextOrders = Array.isArray(data) ? data : Array.isArray(data?.orders) ? data.orders : [];
        setOrders(nextOrders);
        setLoading(false);
        const ordersWithShops = await loadOrderShops(nextOrders, apiRequest, controller.signal);
        if (active) setOrders(ordersWithShops);
      })
      .catch((requestError) => {
        if (active) setError({ status: requestError.status, message: requestError.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; controller.abort(); };
  }, [attempt]);

  const retry = () => { setLoading(true); setError(null); setAttempt((value) => value + 1); };

  const counts = orders.reduce((result, order) => {
    result[getOrderStatus(order.status).group] += 1;
    return result;
  }, { active: 0, delivered: 0, closed: 0 });

  const normalizedQuery = query.trim().toLowerCase();
  const visibleOrders = orders.filter((order) => (
    (filter === "all" || getOrderStatus(order.status).group === filter) &&
    (!normalizedQuery || [order.id, order.orderReference, getOrderStatus(order.status).label, ...getOrderShopNames(order)].some((value) => String(value ?? "").toLowerCase().includes(normalizedQuery)))
  )).sort((left, right) => {
    const difference = (Date.parse(right.createdAt) || 0) - (Date.parse(left.createdAt) || 0);
    return sort === "oldest" ? -difference : difference;
  });

  const trackOrder = async (event) => {
    event.preventDefault();
    setTracking(true);
    setTrackingError("");
    setTrackedOrder(null);
    const formData = new FormData(event.currentTarget);
    try {
      const result = await apiRequest(API_ENDPOINTS.trackOrder, {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          orderReference: String(formData.get("orderReference")).trim(),
          phone: String(formData.get("phone")).trim(),
        }),
      });
      if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new Error("Order not found. Please verify your reference and phone number.");
      }
      setTrackedOrder(result);
    } catch (requestError) {
      setTrackingError(requestError.message || "Could not find this order.");
    } finally {
      setTracking(false);
    }
  };

  return (
    <main className="oh-page">
      <div className="oh-shell">
        <nav className="oh-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <span aria-current="page">My Orders</span>
        </nav>

        {isSeller && (
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            background: "var(--theme-accent-soft)",
            border: "1px solid var(--theme-border)",
            borderRadius: "12px",
            padding: "14px 18px",
            marginBottom: "20px",
            fontSize: "13px",
            color: "var(--theme-accent-hover)",
          }}>
            <div>
              <strong>Merchant workspace:</strong> Looking for customer orders placed with your shop?
            </div>
            <Link href="/seller/orders" className="oh-button oh-button-small" style={{ background: "var(--theme-dark)", borderColor: "var(--theme-dark)" }}>
              Go to Customer Orders →
            </Link>
          </div>
        )}

        <header className="oh-header">
          <div>
            <p className="oh-eyebrow">Purchases & Deliveries</p>
            <h1>My Orders<span>.</span></h1>
            <p>Track your deliveries, check receipts, and view details of your past purchases.</p>
          </div>
          <Link href="/shop" className="oh-button oh-button-outline">
            <OrderIcon name="bag" size={17} />
            Explore Catalog
            <OrderIcon name="arrow" size={17} />
          </Link>
        </header>

        {!error && (
          <section className="oh-stats" aria-label="Order overview">
            {[
              { label: "Total Orders", value: orders.length, icon: "bag", note: "All placed orders" },
              { label: "In Delivery", value: counts.active, icon: "truck", note: "On the way to you" },
              { label: "Delivered", value: counts.delivered, icon: "check", note: "Successfully received" },
            ].map((stat) => (
              <div className="oh-stat" key={stat.label}>
                <span className={"oh-icon-tile " + (stat.icon === "check" ? "oh-icon-green" : "")}>
                  <OrderIcon name={stat.icon} size={22} />
                </span>
                <div>
                  <span className="oh-stat-label">{stat.label}</span>
                  <strong>{loading ? <span className="oh-skeleton oh-stat-placeholder" /> : stat.value.toLocaleString()}</strong>
                  <small>{stat.note}</small>
                </div>
              </div>
            ))}
          </section>
        )}

        <div className="oh-history-layout">
          <section className="oh-history-main" aria-label="Order history">
            <div className="oh-section-heading">
              <h2>Orders</h2>
              {!loading && !error && <span>{orders.length} {orders.length === 1 ? "order" : "orders"}</span>}
            </div>

            {!loading && !error && orders.length > 0 && (
              <>
                <div className="oh-filters" role="group" aria-label="Filter orders by status">
                  {filters.map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      className={filter === option.id ? "is-active" : ""}
                      aria-pressed={filter === option.id}
                      onClick={() => setFilter(option.id)}
                    >
                      {option.label}
                      <span>{option.id === "all" ? orders.length : counts[option.id]}</span>
                    </button>
                  ))}
                </div>

                <div className="oh-toolbar">
                  <label className="oh-search">
                    <OrderIcon name="search" size={18} />
                    <span className="oh-sr-only">Search orders by reference, shop name, or status</span>
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search by order ID, shop, or status…"
                    />
                  </label>
                  <label className="oh-sort">
                    <span className="oh-sr-only">Sort orders</span>
                    <select value={sort} onChange={(event) => setSort(event.target.value)}>
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                  </label>
                </div>
                <p className="oh-sr-only" role="status">{visibleOrders.length} matching orders</p>
              </>
            )}

            {loading ? (
              <OrderLoading />
            ) : error ? (
              <div className="oh-empty" role="alert">
                <span className="oh-empty-icon">
                  <OrderIcon name={error.status === 401 ? "shield" : "package"} size={30} />
                </span>
                <h2>{error.status === 401 ? "Sign in to view your orders" : "Could not load orders"}</h2>
                <p>
                  {error.status === 401
                    ? "Please sign in to access your purchase history and order details."
                    : error.message || "Something went wrong. Please try again."}
                </p>
                {error.status === 401 ? (
                  <Link href="/authentication/login" className="oh-button">
                    Sign In
                    <OrderIcon name="arrow" size={17} />
                  </Link>
                ) : (
                  <button type="button" className="oh-button" onClick={retry}>
                    Try again
                  </button>
                )}
              </div>
            ) : !orders.length ? (
              <div className="oh-empty">
                <span className="oh-empty-icon">
                  <OrderIcon name="bag" size={32} />
                </span>
                <p className="oh-eyebrow">No purchases yet</p>
                <h2>Start your shopping journey</h2>
                <p>You haven’t placed any orders yet. Discover unique handmade items and small brands.</p>
                <Link href="/shop" className="oh-button">
                  Explore Products
                  <OrderIcon name="arrow" size={17} />
                </Link>
              </div>
            ) : !visibleOrders.length ? (
              <div className="oh-empty oh-empty-compact">
                <OrderIcon name="search" size={28} />
                <h2>No matching orders</h2>
                <p>Try clearing your search term or switching the status filter.</p>
                <button
                  type="button"
                  className="oh-button oh-button-outline"
                  onClick={() => { setQuery(""); setFilter("all"); }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="oh-order-list">
                {visibleOrders.map((order) => {
                  const items = getOrderItems(order);
                  const quantity = items.reduce((sum, item) => sum + itemQuantity(item), 0);
                  const shops = getOrderShopNames(order);
                  const orderRef = order.orderReference || order.id;
                  const detailHref = "/orders/" + encodeURIComponent(order.id ?? orderRef) + (accountShell ? "?accountShell=true" : "");

                  return (
                    <article className="oh-order-card" key={order.id ?? order.orderReference}>
                      <div className="oh-card-top">
                        <div>
                          <span className="oh-micro-label">Order</span>
                          <h3>#{orderRef}</h3>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>

                      <div className="oh-card-meta">
                        <span>Placed on {formatOrderDate(order.createdAt)}</span>
                        {quantity > 0 && (
                          <>
                            <i />
                            <span>{quantity} {quantity === 1 ? "item" : "items"}</span>
                          </>
                        )}
                      </div>

                      <div className="oh-card-shop">
                        <span className="oh-icon-tile">
                          <OrderIcon name="shop" size={20} />
                        </span>
                        <div>
                          <span className="oh-micro-label">{shops.length > 1 ? "Shops" : "Store"}</span>
                          <strong>{shops.length ? shops.join(", ") : "SocialCart Verified Seller"}</strong>
                        </div>
                      </div>

                      <div className="oh-card-bottom">
                        <div>
                          <span className="oh-micro-label">Total Amount</span>
                          <strong>{formatMoney(order.total)}</strong>
                        </div>
                        {order.id != null && (
                          <Link
                            href={detailHref}
                            className="oh-button oh-button-outline oh-button-small"
                            aria-label={"View order " + orderRef}
                          >
                            View Order
                            <OrderIcon name="arrow" size={15} />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="oh-sidebar">
            <section className="oh-tracker">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <span className="oh-icon-tile">
                  <OrderIcon name="truck" size={22} />
                </span>
                <button
                  type="button"
                  onClick={() => setShowTracker(!showTracker)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--oh-blue)",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {showTracker ? "Hide tracker" : "Track guest order"}
                </button>
              </div>

              <p className="oh-eyebrow">Order Lookup</p>
              <h2>Track an Order</h2>
              <p>Purchased without logging in? Enter your order reference to view live status.</p>

              {showTracker && (
                <form onSubmit={trackOrder} className="oh-tracking-form" aria-busy={tracking}>
                  <label>
                    Order Reference
                    <input name="orderReference" placeholder="e.g. SC-123456" autoComplete="off" required />
                  </label>
                  <label>
                    Phone Number
                    <input name="phone" type="tel" placeholder="Used during checkout" autoComplete="tel" required />
                  </label>
                  <button className="oh-button" type="submit" disabled={tracking}>
                    {tracking ? "Looking up…" : "Track Order"}
                    {!tracking && <OrderIcon name="arrow" size={17} />}
                  </button>
                  {trackingError && <p className="oh-field-error" role="alert">{trackingError}</p>}
                </form>
              )}

              {trackedOrder && (
                <div className="oh-tracking-result" role="status">
                  <strong>#{trackedOrder.orderReference || trackedOrder.id}</strong>
                  <StatusBadge status={trackedOrder.status} />
                  <dl>
                    <div><dt>Placed</dt><dd>{formatOrderDate(trackedOrder.createdAt)}</dd></div>
                    <div><dt>Total</dt><dd>{formatMoney(trackedOrder.total)}</dd></div>
                    <div><dt>Payment</dt><dd><StatusBadge status={trackedOrder.paymentStatus} payment /></dd></div>
                  </dl>
                </div>
              )}
            </section>

            <div className="oh-community-note" style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)", borderRadius: "14px" }}>
              <OrderIcon name="shield" size={20} />
              <h3>Buyer Protection</h3>
              <p>Every purchase on SocialCart comes with verified tracking, secure checkout, and direct merchant communication.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
