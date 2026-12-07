"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { PAGE_SIZES, retryAdminApi } from "../_lib/adminApi";

/* ----------------------------------------------------------------- icons */

const ICONS = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20v-1.5A5.5 5.5 0 0 1 8.5 13h1A5.5 5.5 0 0 1 15 18.5V20M16 4.5a3.2 3.2 0 0 1 0 6.4M18 13.5a5 5 0 0 1 3 4.6V20" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  shop: <><path d="M3.5 9.5 5 4h14l1.5 5.5a3 3 0 0 1-5.6 1.4 3 3 0 0 1-5.8 0A3 3 0 0 1 3.5 9.5Z" /><path d="M5 12v8h14v-8M10 20v-5h4v5" /></>,
  box: <><path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  chat: <><path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20 12Z" /></>,
  star: <path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3.5Z" />,
  flag: <><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></>,
  tree: <><rect x="9" y="3" width="6" height="5" rx="1" /><rect x="3" y="16" width="6" height="5" rx="1" /><rect x="15" y="16" width="6" height="5" rx="1" /><path d="M12 8v4M6 16v-4h12v4" /></>,
  activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  chevronLeft: <path d="m14.5 6-6 6 6 6" />,
  chevronRight: <path d="m9.5 6 6 6-6 6" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  logout: <path d="M9 4H5v16h4M10 12h11m-4-4 4 4-4 4" />,
  alert: <><path d="M12 3.5 2.5 20h19L12 3.5Z" /><path d="M12 10v4.5M12 17.5v.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5v.01" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3" /></>,
  eye: <><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.9 3.8M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 19 12 19a9 9 0 0 0 4.4-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  ban: <><circle cx="12" cy="12" r="9" /><path d="m5.6 5.6 12.8 12.8" /></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  verified: <><path d="m12 2.5 2.4 1.8 3 .1.9 2.8 2.4 1.8-.9 2.8.9 2.9-2.4 1.7-.9 2.9-3 .1L12 21.5l-2.4-1.8-3-.1-.9-2.9-2.4-1.7.9-2.9-.9-2.8 2.4-1.8.9-2.8 3-.1L12 2.5Z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></>,
  refresh: <><path d="M20 5v5h-5M4 19v-5h5" /><path d="M18.5 9A7 7 0 0 0 6 7.5L4 10M5.5 15A7 7 0 0 0 18 16.5l2-2.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>,
  sparkle: <path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z" />,
  arrowUp: <path d="M12 19V5m-6 6 6-6 6 6" />,
  arrowDown: <path d="M12 5v14m6-6-6 6-6-6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
  truck: <><path d="M3 6h11v10H3zM14 9.5h4l3 3.5V16h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M3 10h18M16 15h2M6 6V4h12v2" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>,
  database: <><ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" /><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5L5 20" /></>,
  heart: <path d="M20.5 8.7c0 5.2-8.5 10.3-8.5 10.3S3.5 13.9 3.5 8.7A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8.5 2.1Z" />,
};

export function AdminIcon({ name, size = 18, className = "" }) {
  return (
    <svg className={`adm-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name] || ICONS.info}
    </svg>
  );
}

/* ------------------------------------------------------------ formatters */

const moneyFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const compactMoneyFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
const numberFormatter = new Intl.NumberFormat("en-US");
const compactFormatter = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const dateFormatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
const dateTimeFormatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

const isNumber = (value) => value != null && value !== "" && Number.isFinite(Number(value));

export const formatMoney = (value) => (isNumber(value) ? moneyFormatter.format(Number(value)) : "—");
export const formatCompactMoney = (value) => (isNumber(value) ? (Math.abs(value) < 10000 ? moneyFormatter.format(Number(value)).replace(/\.00$/, "") : compactMoneyFormatter.format(Number(value))) : "—");
export const formatNumber = (value) => (isNumber(value) ? numberFormatter.format(Number(value)) : "—");
export const formatCompact = (value) => (isNumber(value) ? (Math.abs(value) < 10000 ? numberFormatter.format(Number(value)) : compactFormatter.format(Number(value))) : "—");

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const formatDate = (value) => (toDate(value) ? dateFormatter.format(toDate(value)) : "—");
export const formatDateTime = (value) => (toDate(value) ? dateTimeFormatter.format(toDate(value)) : "—");

export function formatRelative(value) {
  const date = toDate(value);
  if (!date) return "—";
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return dateFormatter.format(date);
}

export function readable(value) {
  return String(value || "").toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/* OrderService creates references as "SC-" + UUID; show the first UUID block in tight spaces. */
export function shortReference(reference) {
  const value = String(reference ?? "");
  const match = /^([A-Za-z]+-)?([0-9a-f]{8})-[0-9a-f]{4}-/i.exec(value);
  return match ? `${match[1] || ""}${match[2].toUpperCase()}` : value;
}

export const initials = (value) => String(value || "?").trim().replace(/^@/, "").slice(0, 1).toUpperCase() || "?";

/* --------------------------------------------------------------- pieces */

const STATUS_TONES = {
  green: ["ACTIVE", "APPROVED", "DELIVERED", "COMPLETED", "PAID", "PUBLISHED", "VISIBLE", "RESOLVED"],
  amber: ["PENDING", "AWAITING_PAYMENT", "CONFIRMED", "PROCESSING", "UNPAID", "OPEN", "OUT_OF_STOCK"],
  blue: ["SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY"],
  red: ["SUSPENDED", "DISABLED", "REJECTED", "CANCELLED", "CANCELED", "REFUNDED", "FAILED", "HIDDEN", "INACTIVE", "BANNED"],
};

/* Orders.paymentMethod is a lowercase string the checkout sends ("cod" | "online"). */
const PAYMENT_METHOD_LABELS = { cod: "Cash on delivery", online: "Online payment" };
export const paymentMethodLabel = (value) => PAYMENT_METHOD_LABELS[String(value || "").toLowerCase()] || readable(value);

/* User.roles is a set of Role rows; older accounts may use SELLER / BUYER. */
const ROLE_ALIASES = { SELLER: "SHOP", ROLE_SHOP: "SHOP", ROLE_SELLER: "SHOP", BUYER: "USER", ROLE_USER: "USER", ROLE_ADMIN: "ADMIN" };
const normalizeRole = (role) => {
  const key = String(role || "").toUpperCase();
  return ROLE_ALIASES[key] || key;
};
export function primaryRole(user) {
  const roles = [user?.role, ...(Array.isArray(user?.roles) ? user.roles : [])]
    .map((role) => normalizeRole(typeof role === "string" ? role : role?.roleName))
    .filter(Boolean);
  return ["ADMIN", "SHOP", "USER"].find((role) => roles.includes(role)) || "USER";
}

export function statusTone(status) {
  const key = String(status || "").toUpperCase();
  return Object.keys(STATUS_TONES).find((tone) => STATUS_TONES[tone].includes(key)) || "neutral";
}

export function Badge({ tone = "neutral", icon, children }) {
  return (
    <span className={`adm-badge adm-badge-${tone}`}>
      {icon ? <AdminIcon name={icon} size={12} /> : <span className="adm-badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <Badge tone={statusTone(status)}>{readable(status) || "Unknown"}</Badge>;
}

export function RoleBadge({ role }) {
  const key = normalizeRole(role) || "USER";
  const label = key === "SHOP" ? "Seller" : key === "ADMIN" ? "Admin" : "Buyer";
  return <span className={`adm-role adm-role-${key.toLowerCase()}`}>{label}</span>;
}

export function Avatar({ name, src, square = false, size = 34 }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`adm-avatar ${square ? "is-square" : ""}`} style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {src && !failed
        // Images come from independent shops on arbitrary hosts.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
        : initials(name)}
    </span>
  );
}

export function Identity({ name, subtitle, src, square, href, after }) {
  return (
    <span className="adm-identity">
      <Avatar name={name} src={src} square={square} />
      <span className="adm-identity-text">
        {href
          ? <Link href={href} className="adm-identity-name" onClick={(event) => event.stopPropagation()}>{name}{after}</Link>
          : <strong className="adm-identity-name">{name}{after}</strong>}
        {subtitle && <small>{subtitle}</small>}
      </span>
    </span>
  );
}

export function Stars({ rating }) {
  const value = Math.round(Number(rating) || 0);
  return (
    <span className="adm-stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((step) => <AdminIcon key={step} name="star" size={13} className={step <= value ? "is-on" : ""} />)}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="adm-page-header">
      <div>
        {eyebrow && <p className="adm-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="adm-page-description">{description}</p>}
      </div>
      {actions && <div className="adm-page-actions">{actions}</div>}
    </header>
  );
}

/** Shown whenever a page is rendering sample data instead of the real API. */
export function DemoNotice({ source, error, onRetry }) {
  if (source !== "demo") return null;
  return (
    <div className="adm-demo-notice" role="note">
      <AdminIcon name="database" size={18} />
      <p>
        <strong>Showing sample data.</strong> {error || "The admin API is not available yet."} Changes here are not saved.
      </p>
      {onRetry && (
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => { retryAdminApi(); onRetry(); }}>
          <AdminIcon name="refresh" size={14} /> Try the API again
        </button>
      )}
    </div>
  );
}

export function StatusTabs({ tabs, value, counts, onChange, label = "Filter by status" }) {
  return (
    <div className="adm-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => {
        const selected = tab.value === value;
        const count = counts?.[tab.value];
        return (
          <button key={tab.value} type="button" role="tab" aria-selected={selected}
            className={selected ? "is-active" : ""} onClick={() => onChange(tab.value)}>
            {tab.label}
            {count != null && <span className="adm-tab-count">{formatCompact(count)}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({ value, onSearch, placeholder = "Search", label = "Search" }) {
  const [text, setText] = useState(value || "");
  const onSearchRef = useRef(onSearch);
  useEffect(() => { onSearchRef.current = onSearch; });
  useEffect(() => {
    const timer = window.setTimeout(() => onSearchRef.current(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  return (
    <label className="adm-search">
      <AdminIcon name="search" size={16} />
      <span className="adm-sr-only">{label}</span>
      <input type="search" value={text} placeholder={placeholder} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

export function FilterSelect({ label, value, options, onChange }) {
  const fieldId = useId();
  return (
    <span className="adm-filter">
      <label htmlFor={fieldId}>{label}</label>
      <select id={fieldId} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </span>
  );
}

export function Toolbar({ children, end }) {
  return (
    <div className="adm-toolbar">
      <div className="adm-toolbar-filters">{children}</div>
      {end && <div className="adm-toolbar-end">{end}</div>}
    </div>
  );
}

export function EmptyState({ icon = "search", title, children }) {
  return (
    <div className="adm-empty">
      <span><AdminIcon name={icon} size={22} /></span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="adm-empty adm-error" role="alert">
      <span><AdminIcon name="alert" size={22} /></span>
      <strong>Couldn’t load this data</strong>
      <p>{message}</p>
      {onRetry && <button type="button" className="adm-btn adm-btn-ghost" onClick={onRetry}><AdminIcon name="refresh" size={15} /> Try again</button>}
    </div>
  );
}

/**
 * Generic data table.
 * columns: [{ key, label, render(row), sortKey?, align?, width?, hideOnMobile? }]
 */
export function DataTable({ columns, rows, rowKey = "id", sort, onSort, onRowClick, isLoading, isRefreshing, empty, caption }) {
  const [sortField, sortDirection] = String(sort || "").split(",");

  const headerCell = (column) => {
    if (!column.sortKey || !onSort) return column.label;
    const active = sortField === column.sortKey;
    const next = active && sortDirection === "desc" ? "asc" : "desc";
    return (
      <button type="button" className={`adm-sort ${active ? "is-active" : ""}`} onClick={() => onSort(`${column.sortKey},${next}`)}>
        {column.label}
        <AdminIcon name={active && sortDirection === "asc" ? "arrowUp" : "arrowDown"} size={12} />
      </button>
    );
  };

  return (
    <div className={`adm-table-wrap ${isRefreshing ? "is-refreshing" : ""}`} aria-busy={isLoading || isRefreshing}>
      <table className="adm-table">
        {caption && <caption className="adm-sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" style={{ width: column.width, textAlign: column.align }}
                className={column.hideOnMobile ? "adm-hide-mobile" : ""}
                aria-sort={column.sortKey && sortField === column.sortKey ? (sortDirection === "asc" ? "ascending" : "descending") : undefined}>
                {headerCell(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: 6 }, (_, index) => (
              <tr key={index} className="adm-skeleton-row">
                {columns.map((column) => <td key={column.key} className={column.hideOnMobile ? "adm-hide-mobile" : ""}><span className="adm-skeleton" /></td>)}
              </tr>
            ))
            : rows.map((row) => (
              <tr
                key={row[rowKey]}
                className={onRowClick ? "is-clickable" : ""}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? (event) => {
                  if (!event.target.closest("button, a, input, select, textarea, label")) onRowClick(row);
                } : undefined}
                onKeyDown={onRowClick ? (event) => {
                  if (event.key === "Enter" && event.target === event.currentTarget) onRowClick(row);
                } : undefined}
              >
                {columns.map((column) => (
                  <td key={column.key} style={{ textAlign: column.align }} className={column.hideOnMobile ? "adm-hide-mobile" : ""}>
                    {column.render ? column.render(row) : row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {!isLoading && rows.length === 0 && empty}
    </div>
  );
}

export function Pagination({ page, onPage, onSize }) {
  if (!page) return null;
  const { number, size, totalElements, totalPages } = page;
  const first = totalElements ? number * size + 1 : 0;
  const last = Math.min(totalElements, number * size + size);
  return (
    <nav className="adm-pagination" aria-label="Pagination">
      <span>
        {totalElements ? <>Showing <strong>{formatNumber(first)}–{formatNumber(last)}</strong> of <strong>{formatNumber(totalElements)}</strong></> : "No results"}
      </span>
      <div className="adm-pagination-controls">
        <FilterSelect label="Rows" value={String(size)} onChange={(value) => onSize(Number(value))}
          options={PAGE_SIZES.map((option) => ({ value: String(option), label: String(option) }))} />
        <button type="button" className="adm-icon-btn" onClick={() => onPage(number - 1)} disabled={number <= 0} aria-label="Previous page">
          <AdminIcon name="chevronLeft" size={16} />
        </button>
        <span className="adm-page-indicator">Page {formatNumber(number + 1)} of {formatNumber(Math.max(1, totalPages))}</span>
        <button type="button" className="adm-icon-btn" onClick={() => onPage(number + 1)} disabled={number + 1 >= totalPages} aria-label="Next page">
          <AdminIcon name="chevronRight" size={16} />
        </button>
      </div>
    </nav>
  );
}

/** List query state: page/size/search/sort plus arbitrary filters. Filter changes reset to page 0. */
export function useListQuery(initial) {
  const [query, setQuery] = useState({ page: 0, size: 20, search: "", ...initial });
  const setFilter = useCallback((key, value) => {
    setQuery((current) => (current[key] === value ? current : { ...current, [key]: value, page: 0 }));
  }, []);
  const setPage = useCallback((page) => setQuery((current) => ({ ...current, page: Math.max(0, page) })), []);
  const setSize = useCallback((size) => setQuery((current) => ({ ...current, size, page: 0 })), []);
  const setSort = useCallback((sort) => setQuery((current) => ({ ...current, sort, page: 0 })), []);
  const setFilters = useCallback((patch) => setQuery((current) => ({ ...current, ...patch, page: 0 })), []);
  const setSearch = useCallback((search) => setFilter("search", search), [setFilter]);
  return { query, setFilter, setFilters, setPage, setSize, setSort, setSearch };
}

/* ---------------------------------------------------------------- drawer */

export function Drawer({ open, title, subtitle, onClose, children, footer, wide = false }) {
  const closeRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape" && !document.querySelector(".adm-modal-layer")) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="adm-drawer-layer">
      <button type="button" className="adm-drawer-backdrop" aria-label="Close panel" onClick={onClose} tabIndex={-1} />
      <aside className={`adm-drawer ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="adm-drawer-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button ref={closeRef} type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close panel">
            <AdminIcon name="close" size={18} />
          </button>
        </header>
        <div className="adm-drawer-body">{children}</div>
        {footer && <footer className="adm-drawer-footer">{footer}</footer>}
      </aside>
    </div>
  );
}

export function DrawerSection({ title, children, action }) {
  return (
    <section className="adm-drawer-section">
      <div className="adm-drawer-section-heading">
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DetailList({ items }) {
  return (
    <dl className="adm-details">
      {items.filter(([, value]) => value !== undefined && value !== null && value !== "").map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

export function InlineNotice({ tone = "info", children }) {
  return (
    <p className={`adm-inline-notice adm-inline-${tone}`}>
      <AdminIcon name={tone === "info" ? "info" : "alert"} size={15} />
      <span>{children}</span>
    </p>
  );
}

export function Thumb({ src, alt = "", size = 44 }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="adm-thumb" style={{ width: size, height: size }}>
      {src && !failed
        // Product and post images come from arbitrary shop hosts.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
        : <AdminIcon name="image" size={Math.round(size * 0.4)} />}
    </span>
  );
}
