"use client";

import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "../../lib/api";
import { getOrderItemImage } from "../../orders/orderImages";
import { getOrderShopNames } from "../../orders/orderShops";
import { getOrderItems, itemName, itemPrice, itemQuantity } from "../../orders/orderUi";
import { ADMIN_API, useAdminList, useAdminRecord } from "../_lib/adminApi";
import { countBy, matchesSearch, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, DataTable, DemoNotice, DetailList, Drawer, DrawerSection, EmptyState, ErrorState, FilterSelect,
  InlineNotice, PageHeader, Pagination, SearchField, StatusBadge, StatusTabs, Thumb, Toolbar,
  formatDateTime, formatMoney, formatNumber, formatRelative, paymentMethodLabel, readable, shortReference, useListQuery,
} from "../_components/AdminUi";

const LIST = {
  endpoint: ADMIN_API.orders,
  countsEndpoint: ADMIN_API.orderCounts,
  collection: "orders",
  match: (order, query) =>
    (!query.status || query.status === "ALL" || order.status === query.status) &&
    (!query.paymentStatus || query.paymentStatus === "ALL" || order.paymentStatus === query.paymentStatus) &&
    (!query.paymentMethod || query.paymentMethod === "ALL" || order.paymentMethod === query.paymentMethod) &&
    matchesSearch(order, query.search, ["orderReference", "fullName", "username", "email", "phone", "shops"]),
  counts: (orders) => countBy(orders, "status"),
};

/* Orders.status values: OrderService sets PENDING ("cod") or AWAITING_PAYMENT ("online"); SellerOrderService allows the rest. */
const STATUSES = ["PENDING", "AWAITING_PAYMENT", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const STATUS_TABS = [{ value: "ALL", label: "All orders" }, ...STATUSES.map((status) => ({ value: status, label: readable(status) }))];

const PAYMENT_STATUS_OPTIONS = [
  { value: "ALL", label: "Any" },
  { value: "PAID", label: "Paid" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "REFUNDED", label: "Refunded" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "ALL", label: "Any" },
  { value: "cod", label: "Cash on delivery" },
  { value: "online", label: "Online payment" },
];

function customerOf(order) {
  const shipping = order.shippingAddress || {};
  return {
    name: order.fullName || shipping.fullName || order.customerName || order.user?.username || order.username || "Guest",
    username: order.username || order.user?.username || "",
    email: order.email || shipping.email || order.customer?.email || "",
    phone: order.phone || shipping.phone || "",
    address: [order.address || shipping.address, order.city || shipping.city, order.postcode || shipping.postcode].filter(Boolean).join(", "),
  };
}

const shopsOf = getOrderShopNames;

function OrderDrawer({ row, source, onClose, onChanged }) {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();
  const { record, isLoading, error, reload } = useAdminRecord({
    endpoint: ADMIN_API.order(row.id), collection: "orders", recordId: row.id, source, initial: row,
  });
  const order = record || row;
  const [nextStatus, setNextStatus] = useState(order.status || "PENDING");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const customer = customerOf(order);
  const items = getOrderItems(order);
  const history = Array.isArray(order.history) ? order.history : [];
  const reference = order.orderReference || order.id;
  const shortRef = shortReference(reference);
  const paymentStatus = order.paymentStatus || "UNPAID";
  const canMarkPaid = paymentStatus === "UNPAID" && order.status !== "CANCELLED";
  const canMarkRefunded = paymentStatus === "PAID";

  const afterChange = () => {
    reload();
    onChanged();
  };

  const updateStatus = async () => {
    if (nextStatus === order.status) return;
    let reason = note.trim();
    if (nextStatus === "CANCELLED") {
      const answer = await confirm({
        title: `Cancel order #${shortRef}?`,
        message: "The customer and every shop in this order are notified and the stock is returned. If it was paid online, mark the payment as refunded once the money is back with the customer.",
        confirmLabel: "Cancel order",
        tone: "danger",
        reasonLabel: "Reason sent to the customer",
        reasonRequired: true,
      });
      if (!answer) return;
      reason = answer.reason;
    }
    setBusy(true);
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.orderStatus(order.id), { method: "PATCH", body: JSON.stringify({ status: nextStatus, note: reason }) }),
      demo: () => updateDemo("orders", order.id, (current) => ({
        status: nextStatus,
        history: [...(current.history || []), { status: nextStatus, note: reason || null, changedBy: "admin", changedAt: new Date().toISOString() }],
      })),
      success: `Order #${shortRef} is now ${readable(nextStatus).toLowerCase()}.`,
    });
    setBusy(false);
    if (ok) {
      setNote("");
      afterChange();
    }
  };

  /* Orders.paymentStatus is a free String today ("UNPAID" on creation); admins record PAID / REFUNDED by hand. */
  const setPaymentStatus = async (next) => {
    const refunding = next === "REFUNDED";
    const answer = await confirm({
      title: refunding ? `Mark ${formatMoney(order.total)} as refunded?` : `Mark order #${shortRef} as paid?`,
      message: refunding
        ? "Record that the customer got their money back. This doesn't move any money — refund them first."
        : order.paymentMethod === "cod"
          ? "Record that the courier collected the cash for this order."
          : "Record that the online payment arrived. An order awaiting payment moves on to Pending so the shop can confirm it.",
      confirmLabel: refunding ? "Mark refunded" : "Mark paid",
      tone: refunding ? "danger" : "default",
      reasonLabel: refunding ? "Reason" : "Note (optional)",
      reasonRequired: refunding,
    });
    if (!answer) return;
    setBusy(true);
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.orderPaymentStatus(order.id), { method: "PATCH", body: JSON.stringify({ paymentStatus: next, note: answer.reason || null }) }),
      demo: () => updateDemo("orders", order.id, (current) => (
        next === "PAID" && current.status === "AWAITING_PAYMENT"
          ? {
            paymentStatus: next,
            status: "PENDING",
            history: [...(current.history || []), { status: "PENDING", note: "Payment received.", changedBy: "admin", changedAt: new Date().toISOString() }],
          }
          : { paymentStatus: next }
      )),
      success: refunding ? `Order #${shortRef} is marked refunded.` : `Order #${shortRef} is marked paid.`,
    });
    setBusy(false);
    if (ok) {
      if (next === "PAID" && order.status === "AWAITING_PAYMENT") setNextStatus("PENDING");
      afterChange();
    }
  };

  return (
    <Drawer
      open
      wide
      title={`Order #${shortRef}`}
      subtitle={`Placed ${formatDateTime(order.createdAt)}`}
      onClose={onClose}
      footer={canMarkPaid || canMarkRefunded ? (
        <>
          <span className="adm-spacer" />
          {canMarkRefunded && (
            <button type="button" className="adm-btn adm-btn-danger-ghost adm-btn-sm" onClick={() => setPaymentStatus("REFUNDED")} disabled={busy}>
              <AdminIcon name="wallet" size={15} /> Mark refunded
            </button>
          )}
          {canMarkPaid && (
            <button type="button" className="adm-btn adm-btn-success adm-btn-sm" onClick={() => setPaymentStatus("PAID")} disabled={busy}>
              <AdminIcon name="check" size={15} /> Mark paid
            </button>
          )}
        </>
      ) : null}
    >
      <div className="adm-badges" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <StatusBadge status={order.status} />
        <StatusBadge status={paymentStatus} />
        {order.paymentMethod && <span className="adm-role">{paymentMethodLabel(order.paymentMethod)}</span>}
      </div>
      {error && <InlineNotice tone="warning">Showing summary only — {error}</InlineNotice>}

      <DrawerSection title="Update status">
        <div className="adm-inline-field">
          <label className="adm-sr-only" htmlFor="order-status">New status</label>
          <select id="order-status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} disabled={busy}>
            {STATUSES.map((status) => <option key={status} value={status}>{readable(status)}</option>)}
          </select>
          <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" onClick={updateStatus} disabled={busy || nextStatus === order.status}>
            Update status
          </button>
        </div>
        {nextStatus !== order.status && nextStatus !== "CANCELLED" && (
          <label className="adm-field">
            <span>Note for the timeline (optional)</span>
            <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Courier confirmed pickup" />
          </label>
        )}
      </DrawerSection>

      <DrawerSection title={`Items (${formatNumber(items.length)})`}>
        {isLoading && !items.length ? <span className="adm-skeleton" style={{ width: "50%" }} /> : (
          <ul className="adm-item-list">
            {items.map((item, index) => {
              const price = itemPrice(item);
              const quantity = itemQuantity(item);
              const lineTotal = item.subtotal ?? (price == null ? null : price * quantity);
              return (
                <li key={`${item.productId ?? item.id ?? index}-${index}`}>
                  <Thumb src={getOrderItemImage(item)} size={42} />
                  <span>
                    {item.productId != null
                      ? <Link href={`/shop/product/${encodeURIComponent(item.productId)}`} className="adm-strong-link">{itemName(item)}</Link>
                      : <strong>{itemName(item)}</strong>}
                    <small>{item.shopName || item.shop?.shopname || ""} · {formatNumber(quantity)} × {formatMoney(price)}</small>
                  </span>
                  <strong className="adm-num">{lineTotal == null ? "—" : formatMoney(lineTotal)}</strong>
                </li>
              );
            })}
          </ul>
        )}
        <dl className="adm-totals">
          <div><dt>Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
          <div><dt>Shipping</dt><dd>{Number(order.shipping) === 0 ? "Free" : formatMoney(order.shipping)}</dd></div>
          <div className="is-total"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
        </dl>
      </DrawerSection>

      <DrawerSection title="Customer & delivery">
        <DetailList items={[
          ["Reference", <code key="reference" className="adm-muted" style={{ wordBreak: "break-all" }}>{reference}</code>],
          ["Name", customer.name],
          ["Account", customer.username ? <Link href={`/admin/users?search=${encodeURIComponent(customer.username)}`}>{customer.username}</Link> : "Guest checkout"],
          ["Email", customer.email],
          ["Phone", customer.phone],
          ["Ship to", customer.address],
          ["Payment", `${paymentMethodLabel(order.paymentMethod)} · ${readable(paymentStatus)}`],
          ["Shops", shopsOf(order).join(", ")],
        ]} />
      </DrawerSection>

      {history.length > 0 && (
        <DrawerSection title="Timeline">
          <ol className="adm-timeline">
            {[...history].reverse().map((entry, index) => (
              <li key={`${entry.status}-${entry.changedAt ?? entry.at}-${index}`}>
                <span className="adm-timeline-dot" />
                <span>
                  <strong>{readable(entry.status)}</strong>
                  {entry.note && <> — {entry.note}</>}
                  <small>{formatDateTime(entry.changedAt ?? entry.at)}{(entry.changedBy ?? entry.by) ? ` · by ${entry.changedBy ?? entry.by}` : ""}</small>
                </span>
              </li>
            ))}
          </ol>
        </DrawerSection>
      )}
    </Drawer>
  );
}

export default function Orders({ initialStatus, initialSearch }) {
  const { query, setFilter, setPage, setSize, setSort, setSearch } = useListQuery({
    status: initialStatus || "ALL",
    paymentStatus: "ALL",
    paymentMethod: "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const [selected, setSelected] = useState(null);

  const columns = [
    { key: "order", label: "Order", sortKey: "createdAt", render: (order) => (
      <>
        <strong className="adm-nowrap" title={order.orderReference}>#{shortReference(order.orderReference || order.id)}</strong>
        <small className="adm-cell-sub" title={formatDateTime(order.createdAt)}>{formatRelative(order.createdAt)}</small>
      </>
    ) },
    { key: "customer", label: "Customer", render: (order) => {
      const customer = customerOf(order);
      return <><span>{customer.name}</span><small className="adm-cell-sub">{customer.email}</small></>;
    } },
    { key: "shops", label: "Shops", hideOnMobile: true, render: (order) => {
      const shops = shopsOf(order);
      return shops.length ? <>{shops[0]}{shops.length > 1 && <span className="adm-muted"> +{shops.length - 1}</span>}</> : <span className="adm-muted">—</span>;
    } },
    { key: "items", label: "Items", align: "right", hideOnMobile: true, render: (order) => <span className="adm-num">{formatNumber(order.itemsCount ?? getOrderItems(order).length)}</span> },
    { key: "total", label: "Total", align: "right", sortKey: "total", render: (order) => <span className="adm-num">{formatMoney(order.total)}</span> },
    { key: "payment", label: "Payment", hideOnMobile: true, render: (order) => (
      <><StatusBadge status={order.paymentStatus || "UNPAID"} /><small className="adm-cell-sub">{paymentMethodLabel(order.paymentMethod)}</small></>
    ) },
    { key: "status", label: "Status", render: (order) => <StatusBadge status={order.status} /> },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (order) => (
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setSelected(order)}>Manage</button>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Marketplace"
        title="Orders"
        description="All orders across every shop, including guest checkouts. Step in on stuck orders, record payments and see the full timeline."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={STATUS_TABS} value={query.status} counts={list.counts} onChange={(value) => setFilter("status", value)} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search order #, customer, email or shop" label="Search orders" />
        <FilterSelect label="Payment" value={query.paymentStatus} options={PAYMENT_STATUS_OPTIONS} onChange={(value) => setFilter("paymentStatus", value)} />
        <FilterSelect label="Method" value={query.paymentMethod} options={PAYMENT_METHOD_OPTIONS} onChange={(value) => setFilter("paymentMethod", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Orders"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          onRowClick={setSelected}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="receipt" title="No orders match these filters" />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
      {selected && <OrderDrawer key={selected.id} row={selected} source={list.source} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </div>
  );
}

/*
Backend API used by this page (all require the ADMIN authority)
Full JSON: admin-api.md § Orders · entity changes: entity.md § Orders, OrderStatusHistory
----------------------------------------------------------------------------------------
Entity today: Orders { id, user (null = guest), fullName, phone, email, address, city, postcode,
              subtotal, shipping, total, paymentMethod ("cod" | "online"), paymentStatus ("UNPAID"...),
              status, orderReference ("SC-" + UUID), createdAt, items }
              OrderItem { id, order, product, quantity, price, subtotal }
To add:       OrderStatusHistory entity (timeline). Optional: OrderStatus / PaymentStatus enums.

GET /api/admin/orders?page=0&size=20&sort=createdAt,desc&search=SC-3f2a&status=PENDING&paymentStatus=UNPAID&paymentMethod=cod
  Orders from every shop and guest checkout.
  search:        orderReference, fullName, username, email, phone, shop name
  status:        PENDING | AWAITING_PAYMENT | CONFIRMED | PROCESSING | SHIPPED | DELIVERED | CANCELLED
  paymentStatus: UNPAID | PAID | REFUNDED
  paymentMethod: cod | online      (lowercase — the values OrderService accepts)
  sort:          createdAt | total
  Row: { id, orderReference, status, paymentMethod, paymentStatus, subtotal, shipping, total,
         fullName, phone, email, address, city, postcode, createdAt,
         userId, username,              // null for guest checkout
         shops: ["Urban Sole"], itemsCount }

GET /api/admin/orders/counts
  { "ALL": 9120, "PENDING": 31, "AWAITING_PAYMENT": 12, "CONFIRMED": 22, "PROCESSING": 40,
    "SHIPPED": 58, "DELIVERED": 8800, "CANCELLED": 157 }

GET /api/admin/orders/{id}
  Row + "items":   [ { id, productId, productName, productImage, shopId, shopName, quantity, price, subtotal } ]
        "history": [ { status, note, changedBy, changedAt } ]     // OrderStatusHistory, oldest first

PATCH /api/admin/orders/{id}/status            Body: { "status": "CANCELLED", "note": "Customer asked to cancel" }
  Any of the 7 statuses; note required for CANCELLED. Appends an OrderStatusHistory row.
  CANCELLED returns stock (stockQuantity += quantity). 400 for an unknown status.
  SellerOrderService.updateStatus should append history rows too. 200 -> updated order.

PATCH /api/admin/orders/{id}/payment-status    Body: { "paymentStatus": "PAID", "note": null }
  UNPAID -> PAID (cash collected / online payment confirmed); PAID -> REFUNDED (note required).
  When an AWAITING_PAYMENT order becomes PAID, move it to PENDING (+ history row).
  400 for other transitions. 200 -> updated order.
*/
