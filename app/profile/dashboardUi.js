"use client";

import Link from "next/link";
import { OrderIcon, formatMoney, formatOrderDate, getOrderStatus } from "../orders/orderUi";
import AccountSettings from "./accountSettings";

export function DashboardIcon({ name, size = 20 }) {
  const paths = {
    logout: <><path d="M9 4H5v16h4M10 12h11m-4-4 4 4-4 4" /></>,
    sparkle: <><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" /></>,
    heart: <path d="M20.5 4.5a5 5 0 0 0-7 0L12 6l-1.5-1.5a5 5 0 0 0-7 7L12 20l8.5-8.5a5 5 0 0 0 0-7Z" />,
    people: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 5a5 5 0 0 1 3 4v2" />
      </>
    ),
    user: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2" /></>,
    plus: <path d="M12 4v16M4 12h16" />,
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
  };

  if (!paths[name]) return <OrderIcon name={name} size={size} />;

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function DashboardLayout({
  role, title, eyebrow, description, isLoading, updatedAt, onRefresh, children,
}) {
  return (
    <main className={"profile-page profile-" + role + "-page"}>
      <div className="profile-shell">
        <header className="profile-page-heading">
          <div>
            <p className="profile-eyebrow">{eyebrow || (role === "seller" ? "Seller workspace" : "My account")}</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <button type="button" className="profile-button profile-button-outline"
            onClick={onRefresh} disabled={isLoading}>
            <DashboardIcon name="refresh" size={16} />
            {isLoading ? "Updating…" : "Refresh"}
          </button>
        </header>
        {children}
        <p className="profile-updated" role="status">
          {isLoading ? "Updating your dashboard…" : updatedAt ? "Updated with the latest available information." : ""}
        </p>
      </div>
    </main>
  );
}

export function WelcomeCard({ name, greeting = "Welcome back", subtitle, role, action }) {
  return (
    <section className="profile-welcome" aria-label={role === "seller" ? "Shop overview" : "Account overview"}>
      <div className="profile-summary">
        <span className="profile-avatar" aria-hidden="true">
          {role === "seller" ? <DashboardIcon name="shop" size={25} /> : String(name).trim().slice(0, 1).toUpperCase()}
        </span>
        <div>
          <span className="profile-welcome-label">{greeting}</span>
          <h2>{name}</h2>
          <div className="profile-welcome-meta">
            {subtitle && <span>{subtitle}</span>}
            <span className="profile-role">{role === "seller" ? "Seller account" : "Buyer account"}</span>
          </div>
        </div>
      </div>
      <Link href={action.href} className="profile-button">
        <DashboardIcon name={action.icon} size={17} />
        {action.label}
        <DashboardIcon name="arrow" size={16} />
      </Link>
    </section>
  );
}

export function StatGrid({ stats }) {
  return (
    <section className={"profile-stats" + (stats.length === 3 ? " profile-stats-three" : "") + (stats.length === 5 ? " profile-stats-five" : "")}
      aria-label="Dashboard summary">
      {stats.map(({ label, value, resource, icon, tone, href, onClick }) => (
        <Link href={href} onClick={onClick} className="profile-stat" key={label}>
          <span className={"profile-icon-tile profile-tone-" + tone}>
            <DashboardIcon name={icon} size={20} />
          </span>
          <div>
            <span>{label}</span>
            <strong>
              {resource.status === "loading"
                ? <span className="profile-skeleton profile-stat-skeleton" role="status" aria-label={"Loading " + label} />
                : resource.status === "error" ? "—" : value ?? "—"}
            </strong>
          </div>
        </Link>
      ))}
    </section>
  );
}

export function DashboardSection({ id, title, description, icon, action, className = "", children }) {
  return (
    <section id={id} className={"profile-dashboard-card " + className}>
      <div className="profile-section-heading">
        <div>
          <h2>{icon && <DashboardIcon name={icon} size={18} />}{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action && (
          <Link href={action.href} className="profile-text-link">
            {action.label}<DashboardIcon name="arrow" size={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function LoadingRows({ label = "Loading dashboard information" }) {
  return (
    <div className="profile-loading" role="status">
      <span className="profile-sr-only">{label}</span>
      {[0, 1, 2].map((index) => <span key={index} className="profile-skeleton" />)}
    </div>
  );
}

export function SectionMessage({ icon = "package", title, children, href, action }) {
  return (
    <div className="profile-section-message">
      <span className="profile-message-icon"><DashboardIcon name={icon} size={24} /></span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {href && (
        <Link className="profile-text-link" href={href}>
          {action}<DashboardIcon name="arrow" size={14} />
        </Link>
      )}
    </div>
  );
}

export function ResourceContent({ resource, label, onRetry, children }) {
  if (resource.status === "loading") return <LoadingRows label={"Loading " + label} />;
  if (resource.status === "error") {
    return (
      <div className="profile-resource-error" role="alert">
        <p>We couldn’t load {label}.</p>
        <button type="button" className="profile-text-button" onClick={onRetry}>Try again</button>
      </div>
    );
  }
  return children;
}

export function SessionExpired() {
  return (
    <main className="profile-page">
      <div className="profile-shell">
        <SectionMessage icon="shield" title="Please sign in again"
          href="/authentication/login" action="Sign in">
          Your session has expired. Sign in to see your dashboard.
        </SectionMessage>
      </div>
    </main>
  );
}

export function AccountDetails({ resource, identity, onRetry, onSaved, seller = false }) {
  const account = resource.data || {};
  const rows = [
    ["Username", account.username || account.ownerUsername || identity.username],
    ["Account type", seller ? "Seller" : "Buyer"],
    ["Phone number", account.phone || account.phoneNumber],
    ["Member since", account.createdAt ? formatOrderDate(account.createdAt) : null],
    ["Last sign-in", account.lastLoginAt ? formatOrderDate(account.lastLoginAt) : null],
  ].filter(([, value]) => value != null && value !== "");

  return (
    <DashboardSection id="account-details" title={seller ? "Owner account details" : "Account details"}
      description={seller ? "The account behind your shop." : "Your personal account information."} icon="user">
      <ResourceContent resource={resource} label="account details" onRetry={onRetry}>
        <dl className="profile-details">
          {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <AccountSettings email={account.email || identity.email} onSaved={onSaved} />
      </ResourceContent>
    </DashboardSection>
  );
}

export function QuickActions({ actions }) {
  return (
    <div className="profile-actions">
      {actions.map(({ href, icon, title, copy }) => (
        <Link href={href} className="profile-action" key={title}>
          <span className="profile-icon-tile"><DashboardIcon name={icon} size={20} /></span>
          <span><strong>{title}</strong><small>{copy}</small></span>
          <DashboardIcon name="arrow" size={16} />
        </Link>
      ))}
    </div>
  );
}

export function OrderRow({ order, subtitle, href }) {
  const status = getOrderStatus(order.status);
  const reference = order.orderReference || order.id;
  const content = (
    <>
      <div className="profile-order-identity">
        <span className="profile-order-icon"><DashboardIcon name="package" size={19} /></span>
        <div>
          <strong>#{reference}</strong>
          <small>{formatOrderDate(order.createdAt)}{subtitle && <> · {subtitle}</>}</small>
        </div>
      </div>
      <strong className="profile-order-total">{formatMoney(order.total)}</strong>
      <span className={"profile-status profile-status-" + status.tone}>{status.label}</span>
      {href && <span className="profile-order-open"><DashboardIcon name="arrow" size={16} /></span>}
    </>
  );
  return (
    <li>
      {href
        ? <Link href={href} className="profile-order-row has-link" aria-label={"View order " + reference}>{content}</Link>
        : <div className="profile-order-row">{content}</div>}
    </li>
  );
}

export function AccountNote({ seller = false }) {
  return (
    <div className="profile-community-note">
      <DashboardIcon name="shield" size={20} />
      <div>
        <strong>{seller ? "A workspace for your business." : "Your account, your space."}</strong>
        <p>{seller
          ? "Your shop’s sales, products, and customer activity in one place."
          : "Your purchases and favorite finds, thoughtfully kept together."}</p>
      </div>
    </div>
  );
}

export function DashboardLoading({ anonymous = false }) {
  return (
    <main className="profile-page">
      <div className="profile-shell profile-loading-page">
        <p className="profile-eyebrow">Your SocialCart space</p>
        <LoadingRows label={anonymous ? "Opening sign in" : "Loading your dashboard"} />
      </div>
    </main>
  );
}
