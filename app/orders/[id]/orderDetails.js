"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import { loadOrderItemImages } from "../orderImages";
import { OrderIcon, OrderLoading, StatusBadge, ItemImage, formatMoney, formatOrderDate, readable, getOrderStatus, getOrderItems, itemName, itemQuantity, itemPrice } from "../orderUi";
import "../orders.css";

const steps = [
  { label: "Order placed", icon: "bag" },
  { label: "Preparing", icon: "package" },
  { label: "On the way", icon: "truck" },
  { label: "Delivered", icon: "check" },
];

export default function OrderDetails({ id, accountShell = false }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [copyMessage, setCopyMessage] = useState("");
  const ordersHref = "/orders" + (accountShell ? "?accountShell=true" : "");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    apiRequest(API_ENDPOINTS.orderDetails(encodeURIComponent(id)), { signal: controller.signal })
      .then(async (data) => {
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Order details are unavailable. Please try again.");
        }
        if (!active) return;
        setOrder(data);
        const orderWithImages = await loadOrderItemImages(data, apiRequest, controller.signal);
        if (active) setOrder(orderWithImages);
      })
      .catch((requestError) => {
        if (active) setError({ status: requestError.status, message: requestError.message });
      });
    return () => { active = false; controller.abort(); };
  }, [id, attempt]);

  const status = getOrderStatus(order?.status);
  const items = getOrderItems(order);
  const quantity = items.reduce((sum, item) => sum + itemQuantity(item), 0);
  const address = order?.shippingAddress || order || {};
  const paymentMethod = String(order?.paymentMethod || "").toUpperCase();
  const isCod = ["COD", "CASH_ON_DELIVERY"].includes(paymentMethod);
  const reference = order?.orderReference || order?.id || id;
  const subtotal = order?.subtotal ?? (items.length > 0 && items.every((item) => itemPrice(item) != null) ? items.reduce((sum, item) => sum + itemPrice(item) * itemQuantity(item), 0) : null);

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(String(reference));
      setCopyMessage("Reference copied!");
      setTimeout(() => setCopyMessage(""), 3000);
    } catch {
      setCopyMessage("Select the reference above to copy.");
      setTimeout(() => setCopyMessage(""), 3000);
    }
  };

  return (
    <main className="oh-page">
      <div className="oh-shell">
        <nav className="oh-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href={ordersHref}>My orders</Link>
          <span>/</span>
          <span aria-current="page">#{reference}</span>
        </nav>

        <Link href={ordersHref} className="oh-back">
          <OrderIcon name="back" size={17} />
          Back to all orders
        </Link>

        {error ? (
          <div className="oh-empty" role="alert">
            <span className="oh-empty-icon">
              <OrderIcon name="package" size={30} />
            </span>
            <h1>{error.status === 401 ? "Sign in to view this order" : error.status === 404 ? "Order not found" : "Could not load order"}</h1>
            <p>
              {error.status === 401
                ? "Your order details are protected. Please sign in to your account."
                : error.status === 404
                ? "Please verify the order ID in your URL or return to your order list."
                : error.message || "Please try again in a few moments."}
            </p>
            {error.status === 401 ? (
              <Link href="/authentication/login" className="oh-button">
                Sign In
              </Link>
            ) : error.status === 404 ? (
              <Link href={ordersHref} className="oh-button">
                Back to orders
              </Link>
            ) : (
              <button
                type="button"
                className="oh-button"
                onClick={() => { setError(null); setAttempt((value) => value + 1); }}
              >
                Try again
              </button>
            )}
          </div>
        ) : !order ? (
          <OrderLoading details />
        ) : (
          <>
            <header className="oh-header oh-detail-header">
              <div>
                <p className="oh-eyebrow">Order Receipt & Tracking</p>
                <h1>Order <span className="oh-reference">#{reference}</span></h1>
                <p>
                  Placed on {formatOrderDate(order.createdAt)}
                  {quantity > 0 && (
                    <>
                      <span className="oh-meta-dot">·</span>
                      {quantity} {quantity === 1 ? "item" : "items"}
                    </>
                  )}
                </p>
              </div>
              <div className="oh-reference-action">
                <button type="button" className="oh-button oh-button-outline" onClick={copyReference}>
                  <OrderIcon name="copy" size={16} />
                  Copy reference
                </button>
                {copyMessage && <span role="status" style={{ fontWeight: 600 }}>{copyMessage}</span>}
              </div>
            </header>

            <section className={"oh-progress-card oh-progress-" + status.tone} aria-label="Order status">
              <div className="oh-progress-heading">
                <span className="oh-icon-tile">
                  <OrderIcon name={status.icon} size={27} />
                </span>
                <div>
                  <StatusBadge status={order.status} />
                  <h2>{status.title}</h2>
                  <p>{status.description}</p>
                </div>
              </div>
              {status.step >= 0 && (
                <ol className="oh-timeline" aria-label="Delivery progress">
                  {steps.map((step, index) => (
                    <li
                      key={step.label}
                      className={
                        (index <= status.step ? "is-complete " : "") +
                        (index === status.step ? "is-current" : "")
                      }
                      aria-current={index === status.step ? "step" : undefined}
                    >
                      <span className="oh-step-icon">
                        <OrderIcon name={index < status.step ? "check" : step.icon} size={18} />
                      </span>
                      <strong>{step.label}</strong>
                      <small>{index === status.step ? "Current state" : index < status.step ? "Completed" : "Pending"}</small>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <div className="oh-detail-layout">
              <div className="oh-detail-main">
                <section className="oh-panel">
                  <div className="oh-panel-heading">
                    <h2>
                      <OrderIcon name="bag" size={18} />
                      Items in this order
                    </h2>
                    {quantity > 0 && <span>{quantity} {quantity === 1 ? "item" : "items"}</span>}
                  </div>
                  {items.length ? (
                    <div className="oh-detail-items">
                      {items.map((item, index) => {
                        const price = itemPrice(item);
                        const lineTotal = item.total ?? item.lineTotal ?? (price == null ? null : price * itemQuantity(item));
                        return (
                          <div className="oh-detail-item" key={item.id ?? (String(item.productId) + "-" + index)}>
                            <ItemImage item={item} />
                            <div className="oh-item-info">
                              {item.productId != null ? (
                                <Link href={"/shop/product/" + encodeURIComponent(item.productId)}>
                                  {itemName(item)}
                                </Link>
                              ) : (
                                <strong>{itemName(item)}</strong>
                              )}
                              {(item.shopName || item.product?.shopName) && (
                                <small>Sold by {item.shopName || item.product.shopName}</small>
                              )}
                              <p>
                                Qty: {itemQuantity(item)}
                                {price != null && <> <span>·</span> {formatMoney(price)} each</>}
                              </p>
                            </div>
                            <strong className="oh-item-price">{formatMoney(lineTotal)}</strong>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="oh-inline-message">Item details aren’t available for this order.</p>
                  )}
                </section>

                <section className="oh-panel">
                  <div className="oh-panel-heading">
                    <h2>
                      <OrderIcon name="pin" size={18} />
                      Delivery address & contact
                    </h2>
                  </div>
                  <div className="oh-delivery-details">
                    <div>
                      <p className="oh-micro-label">Shipping Address</p>
                      <address>
                        {address.fullName && <strong>{address.fullName}</strong>}
                        {address.address && <span>{address.address}</span>}
                        {(address.city || address.postcode) && (
                          <span>{[address.city, address.postcode].filter(Boolean).join(", ")}</span>
                        )}
                        {!address.address && !address.city && <span>Address details not provided</span>}
                      </address>
                    </div>
                    <div>
                      <p className="oh-micro-label">Contact Details</p>
                      {(address.phone || order.phone) && (
                        <p className="oh-contact-value">📞 {address.phone || order.phone}</p>
                      )}
                      {(address.email || order.email) && (
                        <p className="oh-contact-value">✉️ {address.email || order.email}</p>
                      )}
                      {!(address.phone || order.phone || address.email || order.email) && (
                        <p className="oh-contact-value">Contact details not recorded</p>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              <aside className="oh-detail-sidebar">
                <section className="oh-panel oh-summary">
                  <div className="oh-panel-heading">
                    <h2>Payment summary</h2>
                    <OrderIcon name="wallet" size={18} />
                  </div>
                  <dl className="oh-totals">
                    <div>
                      <dt>Subtotal</dt>
                      <dd>{formatMoney(subtotal)}</dd>
                    </div>
                    <div>
                      <dt>Delivery fee</dt>
                      <dd>
                        {order.shipping != null && Number(order.shipping) === 0 ? (
                          <span className="oh-free">Free</span>
                        ) : (
                          formatMoney(order.shipping)
                        )}
                      </dd>
                    </div>
                    {Number(order.discount) > 0 && (
                      <div>
                        <dt>Discount</dt>
                        <dd>−{formatMoney(order.discount)}</dd>
                      </div>
                    )}
                    {Number(order.tax) > 0 && (
                      <div>
                        <dt>Tax</dt>
                        <dd>{formatMoney(order.tax)}</dd>
                      </div>
                    )}
                    <div className="oh-grand-total">
                      <dt>Total</dt>
                      <dd>{formatMoney(order.total)}</dd>
                    </div>
                  </dl>

                  <div className="oh-payment-info">
                    <span className="oh-icon-tile">
                      <OrderIcon name="wallet" size={19} />
                    </span>
                    <div>
                      <strong>
                        {isCod
                          ? "Cash on delivery"
                          : paymentMethod
                          ? readable(paymentMethod)
                          : "Standard Checkout"}
                      </strong>
                      <StatusBadge status={order.paymentStatus} payment />
                    </div>
                  </div>
                  {isCod && (
                    <p className="oh-payment-note">
                      {["PAID", "COMPLETED"].includes(String(order.paymentStatus).toUpperCase())
                        ? "Payment has been received."
                        : "Please pay upon delivery of the package."}
                    </p>
                  )}
                </section>

                <div className="oh-detail-note" style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)", borderRadius: "12px", padding: "14px" }}>
                  <OrderIcon name="shield" size={20} />
                  <div>
                    <strong>Need help with this order?</strong>
                    <p>Reference #{reference} when contacting customer support or the merchant.</p>
                  </div>
                </div>

                <Link href="/shop" className="oh-button oh-button-outline oh-full-width">
                  Continue Shopping
                  <OrderIcon name="arrow" size={16} />
                </Link>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
