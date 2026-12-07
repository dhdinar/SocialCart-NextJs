"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import useAccountSession from "../../components/account/useAccountSession";
import { DEMO_ENABLED, useAdminBadges } from "../_lib/adminApi";
import { AdminFeedbackProvider } from "./AdminFeedback";
import { AdminIcon, initials } from "./AdminUi";

export const ADMIN_NAV = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", exact: true }] },
  {
    label: "Marketplace",
    items: [
      { href: "/admin/orders", label: "Orders", icon: "receipt" },
      { href: "/admin/products", label: "Products", icon: "box" },
      { href: "/admin/categories", label: "Categories", icon: "tree" },
      { href: "/admin/shops", label: "Shops", icon: "shop", badge: "pendingShops" },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/admin/users", label: "Users", icon: "users" },
      { href: "/admin/posts", label: "Posts", icon: "chat" },
      { href: "/admin/reviews", label: "Reviews", icon: "star" },
      { href: "/admin/reports", label: "Reports", icon: "flag", badge: "openReports" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/activity", label: "Activity log", icon: "activity" },
      { href: "/admin/settings", label: "Settings", icon: "settings" },
    ],
  },
];

/* Development-only: lets you browse the panel with sample data without an ADMIN login. */
const PREVIEW_ALLOWED = DEMO_ENABLED && process.env.NODE_ENV !== "production";
const PREVIEW_KEY = "socialcart-admin-preview";
const PREVIEW_EVENT = "admin-preview-change";

function subscribePreview(callback) {
  window.addEventListener(PREVIEW_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREVIEW_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
const getPreview = () => PREVIEW_ALLOWED && window.sessionStorage.getItem(PREVIEW_KEY) === "1";
const getServerPreview = () => false;

function setPreview(enabled) {
  if (enabled) window.sessionStorage.setItem(PREVIEW_KEY, "1");
  else window.sessionStorage.removeItem(PREVIEW_KEY);
  window.dispatchEvent(new Event(PREVIEW_EVENT));
}

function isActive(pathname, item) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function AccessGate({ session }) {
  const anonymous = session.status === "anonymous";
  return (
    <div className="adm-gate">
      <div className="adm-gate-card">
        <span className="adm-gate-icon"><AdminIcon name="shield" size={26} /></span>
        <p className="adm-eyebrow">SocialCart admin</p>
        <h1>{anonymous ? "Sign in to continue" : "Admin access required"}</h1>
        <p>
          {anonymous
            ? "The admin panel is only available to SocialCart administrators."
            : `You're signed in as ${session.identity?.username}, which doesn't have administrator permissions.`}
        </p>
        <div className="adm-gate-actions">
          {anonymous
            ? <Link href="/authentication/login" className="adm-btn adm-btn-primary">Sign in</Link>
            : <Link href="/profile" className="adm-btn adm-btn-primary">Go to my account</Link>}
          <Link href="/" className="adm-btn adm-btn-ghost">Back to marketplace</Link>
        </div>
        {PREVIEW_ALLOWED && (
          <div className="adm-gate-preview">
            <p><strong>Development preview.</strong> Browse the panel with sample data. This option does not exist in production builds, and the backend still enforces ADMIN on every request.</p>
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setPreview(true)}>
              <AdminIcon name="database" size={15} /> Preview with sample data
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAccountSession();
  const preview = useSyncExternalStore(subscribePreview, getPreview, getServerPreview);
  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath === pathname;
  const isAdmin = session.status === "authenticated" && session.identity?.role === "ADMIN";
  const allowed = isAdmin || preview;
  const badges = useAdminBadges(allowed, pathname);
  const current = ADMIN_NAV.flatMap((group) => group.items).find((item) => isActive(pathname, item));

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setMenuPath(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const logout = () => {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      storage.removeItem("jwt");
      storage.removeItem("role");
    }
    setPreview(false);
    window.dispatchEvent(new Event("auth-change"));
    router.replace("/");
  };

  if (session.status === "loading") {
    return <div className="adm adm-loading-screen" role="status"><span className="adm-spinner" /><span className="adm-sr-only">Loading admin panel</span></div>;
  }
  if (!allowed) return <div className="adm"><AccessGate session={session} /></div>;

  const name = isAdmin ? session.identity.username : "Preview";

  return (
    <AdminFeedbackProvider>
      <div className={`adm adm-shell ${menuOpen ? "is-menu-open" : ""}`}>
        <aside className="adm-sidebar" id="adm-sidebar" aria-label="Admin">
          <div className="adm-brand">
            <Link href="/admin" className="adm-brand-link">
              <span className="adm-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M3 5h2l2.2 9.5a2 2 0 0 0 2 1.5h7.6a2 2 0 0 0 1.9-1.4L21 8H6" /><circle cx="10" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></svg>
              </span>
              <span>Social<b>Cart</b></span>
            </Link>
            <span className="adm-brand-tag">Admin</span>
          </div>
          <nav className="adm-nav" aria-label="Admin sections">
            {ADMIN_NAV.map((group) => (
              <div key={group.label} className="adm-nav-group">
                <p>{group.label}</p>
                {group.items.map((item) => {
                  const active = isActive(pathname, item);
                  const count = item.badge ? badges?.[item.badge] : null;
                  return (
                    <Link key={item.href} href={item.href} className={active ? "is-active" : ""} aria-current={active ? "page" : undefined}
                      onClick={() => setMenuPath(null)}>
                      <AdminIcon name={item.icon} size={18} />
                      <span>{item.label}</span>
                      {count > 0 && <span className="adm-nav-count" aria-label={`${count} need attention`}>{count > 99 ? "99+" : count}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="adm-sidebar-footer">
            <div className="adm-sidebar-user">
              <span className="adm-avatar" aria-hidden="true">{initials(name)}</span>
              <span>
                <strong>{name}</strong>
                <small>{isAdmin ? "Administrator" : "Sample data preview"}</small>
              </span>
            </div>
            <button type="button" className="adm-sidebar-logout" onClick={isAdmin ? logout : () => setPreview(false)}>
              <AdminIcon name="logout" size={16} />
              {isAdmin ? "Log out" : "Exit preview"}
            </button>
          </div>
        </aside>
        <button type="button" className="adm-scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setMenuPath(null)} />
        <div className="adm-main">
          <header className="adm-topbar">
            <button type="button" className="adm-icon-btn adm-menu-btn" aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen} aria-controls="adm-sidebar" onClick={() => setMenuPath(menuOpen ? null : pathname)}>
              <AdminIcon name={menuOpen ? "close" : "menu"} size={20} />
            </button>
            <div className="adm-crumbs">
              <span>Admin</span>
              <AdminIcon name="chevronRight" size={14} />
              <strong>{current?.label || "Dashboard"}</strong>
            </div>
            <div className="adm-topbar-end">
              {!isAdmin && <span className="adm-pill"><AdminIcon name="database" size={14} /> Preview mode</span>}
              <Link href="/" className="adm-btn adm-btn-ghost adm-btn-sm">
                <AdminIcon name="external" size={15} /> <span>View marketplace</span>
              </Link>
            </div>
          </header>
          <main className="adm-content" id="adm-content">{children}</main>
        </div>
      </div>
    </AdminFeedbackProvider>
  );
}

/*
Backend API used by this file
Full JSON: admin-api.md § Badges
--------------------------------
GET /api/admin/badges            (hasAuthority('ADMIN'))
  Lightweight counters for the sidebar; called when the panel opens and on navigation.
  Response 200:
  { "pendingShops": 12, "openReports": 7 }      // Shop.status = PENDING, Report.status = OPEN

Access control: the shell reads the role saved at login (app/lib/auth.js). POST /auth/login
returns { accessToken, role } where role = the user's first Role.roleName, so an admin
account must have the "ADMIN" role (and ideally only that one — the login picks the first).
This check is cosmetic; every /api/admin/** route must enforce hasAuthority('ADMIN')
(the JWT "authorities" claim has no ROLE_ prefix).
*/
