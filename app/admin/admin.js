"use client";

import Link from "next/link";
import { useState } from "react";
import { useAdminDashboard } from "./_lib/adminApi";
import { RankedBars, SegmentedBar, Sparkline, TrendChart, TrendTable, VIZ, bucketSeries } from "./_components/AdminCharts";
import {
  AdminIcon, Avatar, DemoNotice, EmptyState, ErrorState, PageHeader, RoleBadge, StatusBadge,
  formatCompactMoney, formatMoney, formatNumber, formatRelative, paymentMethodLabel, primaryRole, shortReference,
} from "./_components/AdminUi";

const RANGES = [
  { value: "7d", label: "7 days", previous: "previous 7 days" },
  { value: "30d", label: "30 days", previous: "previous 30 days" },
  { value: "90d", label: "90 days", previous: "previous 90 days" },
  { value: "12m", label: "12 months", previous: "previous 12 months" },
];

/*
 * Fixed status → slot mapping (colour follows the status, never its rank). Order = validated slot order.
 * Orders.status has 7 values but the palette has 6 slots, so AWAITING_PAYMENT folds into the
 * "not yet confirmed" segment instead of getting a generated 7th hue.
 */
const ORDER_STATUS_PARTS = [
  { key: "PENDING", statuses: ["PENDING", "AWAITING_PAYMENT"], label: "Pending / awaiting payment", color: VIZ[0] },
  { key: "CONFIRMED", statuses: ["CONFIRMED"], label: "Confirmed", color: VIZ[1] },
  { key: "PROCESSING", statuses: ["PROCESSING"], label: "Processing", color: VIZ[2] },
  { key: "SHIPPED", statuses: ["SHIPPED"], label: "Shipped", color: VIZ[3] },
  { key: "CANCELLED", statuses: ["CANCELLED", "CANCELED"], label: "Cancelled", color: VIZ[4] },
  { key: "DELIVERED", statuses: ["DELIVERED"], label: "Delivered", color: VIZ[5] },
];

const list = (value) => (Array.isArray(value) ? value : []);

/* Accepts the documented response and the older flat { users, shops, reports, ... } shape. */
function normalizeDashboard(data) {
  const summary = data?.summary || {};
  const pending = data?.pending || {};
  return {
    summary: {
      revenue: summary.revenue ?? data?.revenue,
      revenueChange: summary.revenueChange,
      orders: summary.orders ?? data?.orders,
      ordersChange: summary.ordersChange,
      averageOrderValue: summary.averageOrderValue,
      averageOrderValueChange: summary.averageOrderValueChange,
      newUsers: summary.newUsers,
      newUsersChange: summary.newUsersChange,
      totalUsers: summary.totalUsers ?? data?.users,
      totalShops: summary.totalShops ?? data?.shops,
      activeShops: summary.activeShops ?? data?.shops,
      totalProducts: summary.totalProducts ?? data?.products,
    },
    pending: {
      shopApplications: pending.shopApplications ?? data?.newShops ?? 0,
      openReports: pending.openReports ?? data?.reports ?? 0,
      ordersAwaitingConfirmation: pending.ordersAwaitingConfirmation ?? 0,
      reportedPosts: pending.reportedPosts ?? 0,
      reportedReviews: pending.reportedReviews ?? data?.reviewReports ?? 0,
      lowStockProducts: pending.lowStockProducts ?? 0,
    },
    series: list(data?.series),
    ordersByStatus: list(data?.ordersByStatus),
    topCategories: list(data?.topCategories),
    topShops: list(data?.topShops),
    recentOrders: list(data?.recentOrders),
    recentUsers: list(data?.recentUsers),
  };
}

function Delta({ value, previousLabel, upIsGood = true }) {
  if (value == null || !Number.isFinite(Number(value))) return <span className="adm-delta is-flat">No comparison yet</span>;
  const number = Number(value);
  const direction = number > 0 ? "up" : number < 0 ? "down" : "flat";
  const good = direction === "flat" ? null : (direction === "up") === upIsGood;
  return (
    <span className={`adm-delta ${good === null ? "is-flat" : good ? "is-good" : "is-bad"}`}>
      {direction !== "flat" && <AdminIcon name={direction === "up" ? "arrowUp" : "arrowDown"} size={13} />}
      <strong>{number > 0 ? "+" : ""}{number.toFixed(1)}%</strong>
      <span>vs {previousLabel}</span>
    </span>
  );
}

function StatTile({ label, value, delta, previousLabel, trend, footnote, icon }) {
  return (
    <article className="adm-card adm-stat">
      <div className="adm-stat-head">
        <span className="adm-stat-icon"><AdminIcon name={icon} size={17} /></span>
        <h3>{label}</h3>
      </div>
      <div className="adm-stat-body">
        <strong className="adm-stat-value">{value}</strong>
        {trend && <Sparkline values={trend} label={`${label} trend`} />}
      </div>
      {delta !== undefined ? <Delta value={delta} previousLabel={previousLabel} /> : <span className="adm-delta is-flat">{footnote}</span>}
    </article>
  );
}

function AttentionItem({ href, icon, label, count, hint }) {
  return (
    <li>
      <Link href={href} className={`adm-attention-item ${count > 0 ? "has-items" : ""}`}>
        <span className="adm-attention-icon"><AdminIcon name={icon} size={17} /></span>
        <span className="adm-attention-text">
          <strong>{label}</strong>
          <small>{hint}</small>
        </span>
        <span className="adm-attention-count">{formatNumber(count)}</span>
        <AdminIcon name="chevronRight" size={15} />
      </Link>
    </li>
  );
}

function CardHeading({ title, description, action }) {
  return (
    <div className="adm-card-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export default function Admin() {
  const [range, setRange] = useState("30d");
  const [view, setView] = useState("chart");
  const dashboard = useAdminDashboard(range);
  const rangeInfo = RANGES.find((item) => item.value === range);
  const monthly = range === "12m";

  if (dashboard.isLoading) {
    return (
      <div className="adm-page">
        <PageHeader eyebrow="Platform overview" title="Dashboard" description="How SocialCart is doing across shops, orders and the community." />
        <div className="adm-overview-skeleton" role="status">
          <span className="adm-sr-only">Loading dashboard</span>
          {[0, 1, 2, 3].map((index) => <span key={index} className="adm-skeleton adm-skeleton-card" />)}
        </div>
      </div>
    );
  }

  if (!dashboard.data) {
    return (
      <div className="adm-page">
        <PageHeader eyebrow="Platform overview" title="Dashboard" />
        <ErrorState message={dashboard.error} onRetry={dashboard.reload} />
      </div>
    );
  }

  const data = normalizeDashboard(dashboard.data);
  const { summary, pending, series } = data;
  const statusCounts = new Map(data.ordersByStatus.map((entry) => [String(entry.status).toUpperCase(), Number(entry.count) || 0]));
  const statusParts = ORDER_STATUS_PARTS.map((part) => ({
    ...part,
    value: part.statuses.reduce((sum, status) => sum + (statusCounts.get(status) || 0), 0),
  }));
  const statusTotal = statusParts.reduce((sum, part) => sum + part.value, 0);
  const orderTrend = bucketSeries(series.map((row) => Number(row.orders) || 0));
  const userTrend = bucketSeries(series.map((row) => Number(row.newUsers) || 0));
  const revenueBuckets = bucketSeries(series.map((row) => Number(row.revenue) || 0));
  const aovTrend = revenueBuckets.map((revenue, index) => (orderTrend[index] ? revenue / orderTrend[index] : 0));
  const attentionTotal = pending.shopApplications + pending.openReports + pending.ordersAwaitingConfirmation;

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Platform overview"
        title="Dashboard"
        description="How SocialCart is doing across shops, orders and the community."
      />

      <div className="adm-filter-row">
        <div className="adm-segmented-control" role="radiogroup" aria-label="Time range">
          {RANGES.map((item) => (
            <button key={item.value} type="button" role="radio" aria-checked={range === item.value}
              className={range === item.value ? "is-active" : ""} onClick={() => setRange(item.value)}>
              {item.label}
            </button>
          ))}
        </div>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={dashboard.reload} disabled={dashboard.isRefreshing}>
          <AdminIcon name="refresh" size={15} /> {dashboard.isRefreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <DemoNotice source={dashboard.source} error={dashboard.error} onRetry={dashboard.reload} />

      <div className={`adm-overview ${dashboard.isRefreshing ? "is-refreshing" : ""}`}>
        <section className="adm-card adm-revenue" aria-labelledby="revenue-title">
          <div className="adm-revenue-head">
            <div>
              <h2 id="revenue-title">Gross sales</h2>
              <p className="adm-hero-figure">{formatMoney(summary.revenue)}</p>
              <Delta value={summary.revenueChange} previousLabel={rangeInfo.previous} />
            </div>
            <div className="adm-segmented-control is-small" role="radiogroup" aria-label="Show sales as">
              {["chart", "table"].map((option) => (
                <button key={option} type="button" role="radio" aria-checked={view === option}
                  className={view === option ? "is-active" : ""} onClick={() => setView(option)}>
                  {option === "chart" ? "Chart" : "Table"}
                </button>
              ))}
            </div>
          </div>
          <p className="adm-card-note">Last {rangeInfo.label} · {monthly ? "monthly" : "daily"} totals · excludes cancelled and refunded orders</p>
          {series.length === 0
            ? <EmptyState icon="activity" title="No sales in this period yet" />
            : view === "chart"
              ? (
                <TrendChart
                  data={series}
                  valueKey="revenue"
                  label="Gross sales"
                  monthly={monthly}
                  formatValue={formatMoney}
                  formatAxis={formatCompactMoney}
                  details={(row) => [["Orders", formatNumber(row.orders)], ["New users", formatNumber(row.newUsers)]]}
                />
              )
              : (
                <TrendTable data={series} monthly={monthly} columns={[
                  { key: "revenue", label: "Gross sales", format: formatMoney },
                  { key: "orders", label: "Orders", format: formatNumber },
                  { key: "newUsers", label: "New users", format: formatNumber },
                ]} />
              )}
        </section>

        <section className="adm-card adm-attention" aria-labelledby="attention-title">
          <CardHeading
            title={<span id="attention-title">Needs attention</span>}
            description={attentionTotal ? `${formatNumber(attentionTotal)} items are waiting on an admin.` : "You're all caught up."}
          />
          <ul className="adm-attention-list">
            <AttentionItem href="/admin/shops?status=PENDING" icon="shop" label="Shop applications" hint="Approve or reject new sellers" count={pending.shopApplications} />
            <AttentionItem href="/admin/reports?status=OPEN" icon="flag" label="Open reports" hint="Flagged by the community" count={pending.openReports} />
            <AttentionItem href="/admin/orders?status=PENDING" icon="receipt" label="Unconfirmed orders" hint="Waiting for the shop to confirm" count={pending.ordersAwaitingConfirmation} />
            <AttentionItem href="/admin/posts?tab=REPORTED" icon="chat" label="Reported posts" hint="Still visible in the feed" count={pending.reportedPosts} />
            <AttentionItem href="/admin/reviews?tab=REPORTED" icon="star" label="Reported reviews" hint="Still visible on products" count={pending.reportedReviews} />
            <AttentionItem href="/admin/products?stock=LOW" icon="box" label="Low-stock products" hint="At or below the stock threshold" count={pending.lowStockProducts} />
          </ul>
        </section>

        <div className="adm-stat-row">
          <StatTile icon="receipt" label="Orders" value={formatNumber(summary.orders)} delta={summary.ordersChange} previousLabel={rangeInfo.previous} trend={orderTrend} />
          <StatTile icon="wallet" label="Average order value" value={formatMoney(summary.averageOrderValue)} delta={summary.averageOrderValueChange} previousLabel={rangeInfo.previous} trend={aovTrend} />
          <StatTile icon="users" label="New users" value={formatNumber(summary.newUsers)} delta={summary.newUsersChange} previousLabel={rangeInfo.previous} trend={userTrend} />
          <StatTile icon="shop" label="Active shops" value={formatNumber(summary.activeShops)}
            footnote={`${formatNumber(summary.totalUsers)} users · ${formatNumber(summary.totalProducts)} products`} />
        </div>

        <section className="adm-card" aria-labelledby="status-title">
          <CardHeading title={<span id="status-title">Orders by status</span>} description={`${formatNumber(statusTotal)} orders placed in the last ${rangeInfo.label}`} />
          <SegmentedBar parts={statusParts} label="Orders by status" formatValue={formatNumber} />
          <ul className="adm-legend-list">
            {statusParts.map((part) => (
              <li key={part.key}>
                <i className="adm-swatch" style={{ background: part.color }} aria-hidden="true" />
                <Link href={`/admin/orders?status=${part.key}`}>{part.label}</Link>
                <strong>{formatNumber(part.value)}</strong>
                <span>{statusTotal ? `${Math.round((part.value / statusTotal) * 100)}%` : "—"}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="adm-card" aria-labelledby="categories-title">
          <CardHeading title={<span id="categories-title">Top categories</span>} description="Sales by main category"
            action={<Link href="/admin/categories" className="adm-text-link">Manage</Link>} />
          {data.topCategories.length
            ? <RankedBars
              label="Top categories by sales"
              items={data.topCategories.map((category) => ({ key: category.id ?? category.name, label: category.name, value: Number(category.revenue) || 0, orders: category.orders }))}
              formatValue={formatCompactMoney}
              details={(item) => `${formatNumber(item.orders)} items sold`}
            />
            : <EmptyState icon="tree" title="No category sales yet" />}
        </section>

        <section className="adm-card" aria-labelledby="shops-title">
          <CardHeading title={<span id="shops-title">Top shops</span>} description="By sales in this period"
            action={<Link href="/admin/shops" className="adm-text-link">All shops</Link>} />
          {data.topShops.length ? (
            <ol className="adm-rank-list">
              {data.topShops.map((shop, index) => (
                <li key={shop.id ?? shop.username}>
                  <span className="adm-rank">{index + 1}</span>
                  <Avatar name={shop.shopname ?? shop.shopName} src={shop.logoUrl} square size={32} />
                  <span className="adm-rank-name">
                    <Link href={`/shops/${encodeURIComponent(shop.username || "")}`}>{shop.shopname ?? shop.shopName}</Link>
                    {shop.verified && <AdminIcon name="verified" size={14} className="adm-verified" />}
                    <small>{formatNumber(shop.orders)} orders · {formatNumber(shop.followersCount)} followers</small>
                  </span>
                  <strong className="adm-num">{formatCompactMoney(shop.revenue)}</strong>
                </li>
              ))}
            </ol>
          ) : <EmptyState icon="shop" title="No shop sales yet" />}
        </section>

        <section className="adm-card adm-span-2" aria-labelledby="recent-orders-title">
          <CardHeading title={<span id="recent-orders-title">Recent orders</span>}
            action={<Link href="/admin/orders" className="adm-text-link">View all orders</Link>} />
          {data.recentOrders.length ? (
            <div className="adm-table-wrap is-flush">
              <table className="adm-table adm-table-compact">
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Customer</th>
                    <th scope="col" className="adm-hide-mobile">Payment</th>
                    <th scope="col">Status</th>
                    <th scope="col" style={{ textAlign: "right" }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td><Link href={`/admin/orders?search=${encodeURIComponent(order.orderReference || order.id)}`} className="adm-strong-link adm-nowrap" title={order.orderReference}>#{shortReference(order.orderReference || order.id)}</Link><small className="adm-cell-sub">{formatRelative(order.createdAt)}</small></td>
                      <td>{order.fullName || order.username || "Guest"}</td>
                      <td className="adm-hide-mobile">{order.paymentMethod ? paymentMethodLabel(order.paymentMethod) : "—"}</td>
                      <td><StatusBadge status={order.status} /></td>
                      <td className="adm-num">{formatMoney(order.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState icon="receipt" title="No orders yet" />}
        </section>

        <section className="adm-card" aria-labelledby="members-title">
          <CardHeading title={<span id="members-title">New members</span>}
            action={<Link href="/admin/users" className="adm-text-link">All users</Link>} />
          {data.recentUsers.length ? (
            <ul className="adm-member-list">
              {data.recentUsers.map((user) => (
                <li key={user.id ?? user.username}>
                  <Avatar name={user.username} size={32} />
                  <span>
                    <Link href={`/user/${encodeURIComponent(user.username)}`}>{user.username}</Link>
                    <small>{formatRelative(user.createdAt)}</small>
                  </span>
                  <RoleBadge role={primaryRole(user)} />
                </li>
              ))}
            </ul>
          ) : <EmptyState icon="users" title="No new members" />}
        </section>
      </div>
    </div>
  );
}

/*
Backend API used by this page
Full JSON: admin-api.md § Dashboard
-----------------------------------
GET /api/admin/dashboard?range=30d        (ADMIN)
  range: "7d" | "30d" | "90d" | "12m". Daily buckets for 7d/30d/90d, monthly buckets
  (first day of month) for 12m. "…Change" = % change vs the previous period of the same
  length (null when there is no previous data).
  Revenue = SUM(Orders.total) where status != CANCELLED and paymentStatus != REFUNDED.
  newUsers needs User.createdAt (entity.md).

  Response 200:
  {
    "range": "30d",
    "summary": {
      "revenue": 48210.50, "revenueChange": 12.4,
      "orders": 412, "ordersChange": 5.1,
      "averageOrderValue": 117.01, "averageOrderValueChange": 6.9,
      "newUsers": 218, "newUsersChange": -3.2,
      "totalUsers": 2840, "totalShops": 184, "activeShops": 160, "totalProducts": 1432
    },
    "pending": {
      "shopApplications": 12,           // Shop.status = PENDING
      "openReports": 7,                 // Report.status = OPEN
      "ordersAwaitingConfirmation": 9,  // Orders.status = PENDING
      "reportedPosts": 2,               // Post.hidden = false with >= 1 OPEN report
      "reportedReviews": 3,             // Review.hidden = false with >= 1 OPEN report
      "lowStockProducts": 9             // stockQuantity <= settings.lowStockThreshold
    },
    "series": [ { "date": "2026-11-08", "revenue": 1520.40, "orders": 14, "newUsers": 6 } ],
    "ordersByStatus": [ { "status": "PENDING", "count": 31 }, { "status": "AWAITING_PAYMENT", "count": 4 },
                        { "status": "DELIVERED", "count": 280 } ],     // every Orders.status in the range
    "topCategories": [ { "id": 4, "name": "Footwear", "revenue": 8120.00, "orders": 64 } ],  // root categories, top 6, from OrderItem.subtotal
    "topShops": [ { "id": 3, "shopname": "Urban Sole", "username": "urbansole", "logoUrl": null,
                    "verified": true, "revenue": 6120.00, "orders": 51, "followersCount": 1204 } ],  // top 5
    "recentOrders": [ { "id": 981, "orderReference": "SC-3f2a9b1c-…", "fullName": "Nadia Rahman", "username": "nadia",
                        "total": 129.90, "status": "PENDING", "paymentMethod": "cod", "paymentStatus": "UNPAID",
                        "createdAt": "2026-12-07T09:12:00", "itemsCount": 2 } ],   // latest 6
    "recentUsers": [ { "id": 77, "username": "nadia", "email": "nadia@example.com",
                       "role": "USER", "enabled": true, "createdAt": "2026-12-06T18:00:00" } ]   // latest 6
  }

  The older flat response { "users", "shops", "reports", "newShops", "reviewReports" }
  is still understood, but the charts need the fields above.
*/
