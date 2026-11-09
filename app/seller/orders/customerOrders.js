"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import useAccountSession from "../../components/account/useAccountSession";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import { OrderIcon, OrderLoading, StatusBadge, ItemImage, formatMoney, formatOrderDate, getOrderItems, getOrderStatus, itemName, itemPrice, itemQuantity, readable } from "../../orders/orderUi";
import "../../orders/orders.css";
import "./customerOrders.css";

const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const customerName = (order) =>
  order.customerName ||
  order.fullName ||
  order.shippingAddress?.fullName ||
  order.customer?.fullName ||
  "Store Customer";

function orderId(order) {
  return order?.id ?? order?.orderId ?? order?._id ?? order?.uuid ?? order?.orderReference;
}

function readOrders(data) {
  if (Array.isArray(data)) return data;
  const candidates = [
    data?.orders,
    data?.content,
    data?.shopOrders,
    data?.results,
    data?.data,
    data?.data?.orders,
    data?.data?.content,
  ];
  return candidates.find(Array.isArray) || [];
}

function readOrder(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data.order || data.data?.order || data.data || data;
}

export default function CustomerOrders() {
  const session = useAccountSession();

  if (session.status === "loading") {
    return (
      <main className="co-page">
        <OrderLoading />
      </main>
    );
  }

  if (session.status !== "authenticated") {
    return (
      <main className="co-page oh-empty">
        <span className="oh-empty-icon"><OrderIcon name="shield" size={30} /></span>
        <h2>Sign in to manage store orders</h2>
        <p>You need to be signed in to your seller account to manage orders and fulfill deliveries.</p>
        <Link className="oh-button" href="/authentication/login">
          Sign In
        </Link>
      </main>
    );
  }

  if (session.identity.role !== "SHOP") {
    return (
      <main className="co-page oh-empty">
        <span className="oh-empty-icon"><OrderIcon name="shop" size={30} /></span>
        <h2>Merchant workspace</h2>
        <p>This section is reserved for verified shop owners to manage incoming customer orders.</p>
        <Link className="oh-button" href="/orders?accountShell=true">
          View Your Purchases
        </Link>
      </main>
    );
  }

  return <OrderManager key={session.sessionKey} />;
}

function OrderManager() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [selectedId, setSelectedId] = useState(null);
  const [detailOrder, setDetailOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailAttempt, setDetailAttempt] = useState(0);
  const [nextStatus, setNextStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    apiRequest(API_ENDPOINTS.sellerOrders, { signal: controller.signal })
      .then((data) => {
        const list = readOrders(data);
        if (active) setOrders(list);
      })
      .catch((cause) => {
        if (active) setError(cause.message || "Could not load customer orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; controller.abort(); };
  }, [attempt]);

  const refresh = () => {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  };

  const selectedSummary = orders.find((order) => orderId(order) === selectedId);
  const selected = detailOrder && orderId(detailOrder) === selectedId ? detailOrder : selectedSummary;

  useEffect(() => {
    if (selectedId == null) {
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    apiRequest(API_ENDPOINTS.sellerOrderDetails(selectedId), { signal: controller.signal })
      .then((data) => {
        const order = readOrder(data);
        if (!order) throw new Error("Could not retrieve order details.");
        if (active) {
          setDetailOrder(order);
          setNextStatus(getOrderStatus(order.status).key);
        }
      })
      .catch((cause) => {
        if (active && cause.name !== "AbortError") {
          setDetailError(cause.message || "Could not load order details.");
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedId, detailAttempt]);

  const counts = orders.reduce((result, order) => {
    result[getOrderStatus(order.status).group] += 1;
    return result;
  }, { active: 0, delivered: 0, closed: 0 });

  const search = query.trim().toLowerCase();
  const visible = orders.filter((order) =>
    (filter === "all" || getOrderStatus(order.status).group === filter) &&
    (!search || [
      order.id,
      order.orderReference,
      customerName(order),
      order.phone,
      order.shippingAddress?.phone,
      order.status,
      ...getOrderItems(order).map(itemName),
    ].some((value) => String(value ?? "").toLowerCase().includes(search)))
  ).sort((a, b) => ((Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)) * (sort === "oldest" ? -1 : 1));

  const openOrder = (order) => {
    setSelectedId(orderId(order));
    setDetailOrder(null);
    setDetailLoading(true);
    setDetailError("");
    setNextStatus(getOrderStatus(order.status).key);
    setSaveError("");
    setNotice("");
  };

  const updateStatus = async (event) => {
    event.preventDefault();
    const id = orderId(selected);
    if (!selected || id == null || saving || nextStatus === getOrderStatus(selected.status).key) return;
    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      const result = await apiRequest(API_ENDPOINTS.sellerOrderStatus(id), {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const updated = readOrder(result);
      const status = updated?.status || result?.status || nextStatus;
      setOrders((current) =>
        current.map((order) => orderId(order) === id ? { ...order, ...updated, status } : order)
      );
      setDetailOrder((current) => current ? { ...current, ...updated, status } : current);
      setNextStatus(getOrderStatus(status).key);
      setDetailLoading(true);
      setDetailError("");
      setDetailAttempt((value) => value + 1);
      setNotice(`Order #${selected.orderReference || selected.id} marked as ${readable(status).toLowerCase()}.`);
      setTimeout(() => setNotice(""), 4000);
    } catch (cause) {
      setSaveError(cause.message || "Failed to update status. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="co-page">
      <header className="co-header">
        <div>
          <h1>Customer Orders</h1>
        </div>
        <button className="oh-button oh-button-outline" onClick={refresh} disabled={loading || saving}>
          <OrderIcon name="clock" size={16} />
          {loading ? "Refreshing…" : "Refresh Orders"}
        </button>
      </header>

      <section className="co-stats" aria-label="Order overview">
        {[
          ["Total Orders", orders.length, "bag"],
          ["To Fulfill", counts.active, "package"],
          ["Delivered", counts.delivered, "check"],
          ["Cancelled / Closed", counts.closed, "close"],
        ].map(([label, count, icon]) => (
          <div key={label}>
            <span className="oh-icon-tile">
              <OrderIcon name={icon} />
            </span>
            <span>
              {label}
              <strong>{loading || error ? "—" : count}</strong>
            </span>
          </div>
        ))}
      </section>

      {notice && (
        <div style={{
          background: "#eef8f2",
          border: "1px solid #c7ebd3",
          color: "#23683f",
          padding: "10px 16px",
          borderRadius: "10px",
          marginBottom: "16px",
          fontSize: "13px",
          fontWeight: 600,
        }} role="status">
          ✓ {notice}
        </div>
      )}

      <div className="co-workspace">
        <section className="co-orders" aria-label="Customer order list">
          <div className="co-section-title">
            <h2>All Orders</h2>
            <span>{loading || error ? "" : `${orders.length} orders`}</span>
          </div>

          <div className="oh-filters" aria-label="Filter orders">
            {[
              ["all", "All orders"],
              ["active", "To fulfill"],
              ["delivered", "Delivered"],
              ["closed", "Cancelled"],
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={filter === value}
                className={filter === value ? "is-active" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
                <span>{value === "all" ? orders.length : counts[value]}</span>
              </button>
            ))}
          </div>

          <div className="oh-toolbar">
            <label className="oh-search">
              <OrderIcon name="search" size={18} />
              <span className="oh-sr-only">Search customer orders</span>
              <input
                type="search"
                placeholder="Search by reference, customer, or product name…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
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

          {loading ? (
            <OrderLoading />
          ) : error ? (
            <div className="oh-empty" role="alert">
              <OrderIcon name="package" size={30} />
              <h2>Could not load customer orders</h2>
              <p>{error}</p>
              <button className="oh-button" onClick={refresh}>Try again</button>
            </div>
          ) : !visible.length ? (
            <div className="oh-empty">
              <OrderIcon name="bag" size={32} />
              <h2>{orders.length ? "No matching orders" : "No customer orders yet"}</h2>
              <p>
                {orders.length
                  ? "Try clearing filters or search term."
                  : "When customers purchase your products, their orders will show up here for fulfillment."}
              </p>
              {orders.length > 0 && (
                <button
                  className="oh-button oh-button-outline"
                  onClick={() => { setQuery(""); setFilter("all"); }}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="co-list">
              {visible.map((order, index) => (
                <article
                  className={`co-row ${selectedId === orderId(order) ? "is-selected" : ""}`}
                  key={orderId(order) ?? index}
                >
                  <div className="co-row-heading">
                    <strong>#{order.orderReference || order.id}</strong>
                    <StatusBadge status={order.status} />
                  </div>
                  <p>
                    👤 {customerName(order)}
                    <span>Placed {formatOrderDate(order.createdAt)}</span>
                  </p>
                  <div className="co-row-bottom">
                    <span>
                      <strong>{formatMoney(order.total)}</strong> · {getOrderItems(order).reduce((sum, item) => sum + itemQuantity(item), 0)} items
                    </span>
                    <button
                      className="oh-button oh-button-outline oh-button-small"
                      disabled={saving || orderId(order) == null}
                      onClick={() => openOrder(order)}
                      aria-label={`Manage order ${order.orderReference || order.id}`}
                    >
                      {selectedId === orderId(order) ? "Viewing" : "Manage Order"}
                      <OrderIcon name="arrow" size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="co-detail" aria-label="Manage selected order" aria-busy={saving}>
          {!selected ? (
            <div className="co-detail-placeholder">
              <span className="oh-icon-tile">
                <OrderIcon name="package" size={28} />
              </span>
              <p className="oh-eyebrow">Fulfillment Console</p>
              <h2>Select an order</h2>
              <p>Click on any customer order on the left to review shipping addresses, item breakdowns, and update order statuses.</p>
              <div>
                <span><OrderIcon name="check" size={15} /> Confirm order</span>
                <span><OrderIcon name="truck" size={15} /> Ship package</span>
              </div>
            </div>
          ) : (
            <>
              <div className="co-section-title">
                <div>
                  <p className="oh-eyebrow">Order Fulfillment</p>
                  <h2>#{selected.orderReference || selected.id}</h2>
                </div>
                <button
                  className="co-close"
                  aria-label="Close order details"
                  disabled={saving}
                  onClick={() => setSelectedId(null)}
                >
                  <OrderIcon name="close" size={16} />
                </button>
              </div>

              {detailLoading ? (
                <OrderLoading details />
              ) : detailError ? (
                <div className="oh-empty" role="alert">
                  <OrderIcon name="package" size={26} />
                  <p>{detailError}</p>
                  <button className="oh-button oh-button-outline" onClick={() => setSelectedId(null)}>
                    Close and try again
                  </button>
                </div>
              ) : (
                <>
                  <div className="co-detail-meta">
                    <div className="co-detail-statuses">
                      <StatusBadge status={selected.status} />
                      <span className="co-meta-separator" aria-hidden="true">·</span>
                      <span className="co-payment-method">{readable(selected.paymentMethod || "—")}</span>
                      <span className="co-meta-separator" aria-hidden="true">·</span>
                      <StatusBadge status={selected.paymentStatus} payment />
                    </div>
                    <span className="co-muted" style={{ fontSize: "11px" }}>
                      {formatOrderDate(selected.createdAt)}
                    </span>
                  </div>

                  <form onSubmit={updateStatus} className="co-status-form co-status-form-top">
                    <label htmlFor="order-status">Update Fulfillment Status</label>
                    <div className="co-status-controls">
                      <select
                        id="order-status"
                        value={nextStatus}
                        disabled={saving}
                        onChange={(event) => {
                          setNextStatus(event.target.value);
                          setSaveError("");
                        }}
                      >
                        {!statuses.includes(getOrderStatus(selected.status).key) && (
                          <option value={getOrderStatus(selected.status).key}>
                            {readable(selected.status)}
                          </option>
                        )}
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {readable(status)}
                          </option>
                        ))}
                      </select>
                      <button
                        className="oh-button"
                        disabled={saving || loading || nextStatus === getOrderStatus(selected.status).key}
                      >
                        {saving ? "Saving…" : "Save"}
                        <OrderIcon name="check" size={17} />
                      </button>
                    </div>
                    {nextStatus === "CANCELLED" && nextStatus !== getOrderStatus(selected.status).key && (
                      <p className="co-cancel-note">Warning: This will cancel the customer order.</p>
                    )}
                    {saveError && <p className="oh-field-error" role="alert">{saveError}</p>}
                  </form>

                  <div className="co-detail-section">
                    <h3>Ordered Items</h3>
                    {getOrderItems(selected).length ? (
                      getOrderItems(selected).map((item, index) => (
                        <div className="co-item" key={item.id ?? item.productId ?? index}>
                          <ItemImage item={item} />
                          <div>
                            <strong>{itemName(item)}</strong>
                            <span>Qty: {itemQuantity(item)} · {formatMoney(itemPrice(item))} each · {formatMoney(item.subtotal)}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="co-muted">Item details not recorded.</p>
                    )}
                    <div className="co-total">
                      <span>Total Amount</span>
                      <strong>{formatMoney(selected.total)}</strong>
                    </div>
                  </div>

                  <div className="co-detail-section">
                    <h3>Customer & Shipping Details</h3>
                    <strong>{customerName(selected)}</strong>
                    <DeliveryDetails order={selected} />
                  </div>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}

function DeliveryDetails({ order }) {
  const address = order.shippingAddress || order.address;
  const text = typeof address === "string"
    ? [address, order.city, order.postcode].filter(Boolean).join(", ")
    : [
        address?.addressLine1 || address?.address || address?.street,
        address?.addressLine2,
        address?.city,
        address?.state,
        address?.postalCode || order.postcode,
        address?.country,
      ].filter(Boolean).join(", ");
  const phone = order.phone || address?.phone || order.customer?.phone;
  const email = order.email || order.customer?.email;

  return (
    <div className="co-delivery">
      {phone && <p>📞 {phone}</p>}
      {email && <p>✉️ {email}</p>}
      <p>📍 {text || "No shipping address details available."}</p>
    </div>
  );
}
