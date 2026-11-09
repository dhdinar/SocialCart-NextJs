"use client";

import { useState } from "react";
import { getOrderItemImage } from "./orderImages";

export function OrderIcon({ name = "package", size = 20, ...props }) {
  const paths = {
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5" /></>,
    arrow: <><path d="M4 12h16m-6-6 6 6-6 6" /></>,
    back: <path d="M20 12H4m6-6-6 6 6 6" />,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    truck: <><path d="M3 5h11v12H3zM14 9h4l3 4v4h-7" /><circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="3" /><path d="M3 9h18m-6 6h3M6 5V3h12" /></>,
    pin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" /><path d="m8 12 3 3 5-6" /></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V3H3v13h5" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    bag: <><path d="M5 7h14l2 14H3L5 7Z" /><path d="M8 8V6a4 4 0 0 1 8 0v2" /></>,
    shop: <><path d="M3 10h18l-2-7H5l-2 7ZM5 10v11h14V10" /><path d="M9 21v-7h6v7" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.package}</svg>;
}

export function formatMoney(value) {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
}

export function formatOrderDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function readable(value) {
  return String(value || "").toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getOrderStatus(value) {
  const key = String(value || "PENDING").toUpperCase().replaceAll(" ", "_");
  if (["DELIVERED", "COMPLETED"].includes(key)) return { key, label: readable(key), tone: "green", group: "delivered", step: 3, icon: "check", title: "Your order has arrived", description: "Thank you for shopping with our community of independent shops." };
  if (["CANCELLED", "CANCELED", "FAILED", "RETURNED", "REFUNDED"].includes(key)) return { key, label: readable(key), tone: "red", group: "closed", step: -1, icon: "close", title: `Order ${readable(key).toLowerCase()}`, description: "You can find the items and payment information for this order below." };
  if (["SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(key)) return { key, label: readable(key), tone: "blue", group: "active", step: 2, icon: "truck", title: key === "OUT_FOR_DELIVERY" ? "Your order is out for delivery" : "Your order is on its way", description: "Your order is with the delivery team. Keep your phone nearby for updates." };
  if (["CONFIRMED", "PROCESSING", "PREPARING", "PACKED"].includes(key)) return { key, label: readable(key), tone: "amber", group: "active", step: 1, icon: "package", title: "Good things are being prepared", description: "Your order is being prepared for its next step." };
  return { key, label: readable(key), tone: "neutral", group: "active", step: key === "PENDING" ? 0 : -1, icon: "clock", title: key === "PENDING" ? "We’ve received your order" : "Your latest order update", description: key === "PENDING" ? "Your order has been placed and is awaiting confirmation." : "Check the current status and order information below." };
}

export function StatusBadge({ status, payment = false }) {
  const info = payment ? { label: readable(status || "UNPAID"), tone: ["PAID", "COMPLETED", "SUCCESS"].includes(String(status).toUpperCase()) ? "green" : "neutral" } : getOrderStatus(status);
  return <span className={`oh-badge oh-${info.tone}`}><span />{info.label}</span>;
}

export function getOrderItems(order) {
  return Array.isArray(order?.items) ? order.items : [];
}

export function itemName(item) {
  return item.productName || item.name || item.product?.name || `Product #${item.productId ?? item.id ?? "—"}`;
}

export function itemQuantity(item) {
  return Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0 ? Number(item.quantity) : 1;
}

export function itemPrice(item) {
  const price = item.unitPrice ?? item.price ?? item.product?.price;
  return price != null && price !== "" && Number.isFinite(Number(price)) ? Number(price) : null;
}

export function ItemImage({ item }) {
  const [failedSource, setFailedSource] = useState(null);
  const source = getOrderItemImage(item);
  return <div className="oh-item-image">{typeof source === "string" && source && failedSource !== source ? (
    // Order images can come from independent shops with arbitrary image hosts.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={source} alt={itemName(item)} loading="lazy" decoding="async" onError={() => setFailedSource(source)} />
  ) : <OrderIcon name="bag" size={26} />}</div>;
}

export function OrderLoading({ details = false }) {
  return <div className="oh-loading" role="status"><span className="oh-sr-only">Loading {details ? "order details" : "your orders"}…</span>{[0, 1, 2].map((index) => <div className="oh-skeleton-card" key={index}><div className="oh-skeleton oh-skeleton-short" /><div className="oh-skeleton" /><div className="oh-skeleton oh-skeleton-medium" /></div>)}</div>;
}
