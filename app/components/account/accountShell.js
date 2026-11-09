"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import useAccountSession from "./useAccountSession";
import { DashboardIcon } from "../../profile/dashboardUi";
import { accountHref } from "../../profile/dashboardData";
import "./accountShell.css";
import "./accountPages.css";

const buyerItems = [
  { href: "/profile", label: "Dashboard", icon: "grid" },
  { href: "/orders", label: "My orders", icon: "package" },
  { href: "/cart", label: "Shopping bag", icon: "bag" },
  { href: "/saved", label: "Saved items", icon: "heart" },
  { href: "/following", label: "Following", icon: "people" },
];
const sellerItems = [
  { href: "/profile", label: "Dashboard", icon: "grid" },
  { href: "/seller", label: "Shop analytics", icon: "wallet" },
  { href: "/seller/orders", label: "Customer orders", icon: "package" },
  { href: "/authentication/shop/product", label: "Add product", icon: "plus" },
  { href: "/authentication/shop/profile", label: "Shop settings", icon: "shop" },
];

function subscribeToHashChanges(callback) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
  };
}

export default function AccountShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAccountSession();
  const hash = useSyncExternalStore(subscribeToHashChanges, () => window.location.hash, () => "");
  const isShop = session.identity?.role === "SHOP";
  const items = session.status === "loading" ? [] : isShop ? sellerItems : buyerItems;
  const isActive = (href) => {
    const [path, section] = href.split("#");
    if (path === "/profile") return pathname === path && (section ? hash === `#${section}` : !hash);
    if (path === "/seller") return pathname === path;
    if (path === "/cart" && pathname === "/checkout") return true;
    return pathname === path || pathname.startsWith(`${path}/`);
  };
  const renderLink = (item) => {
    const active = isActive(item.href);
    return <Link key={item.href} href={accountHref(item.href)} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
      <span className="account-nav-icon" aria-hidden="true"><DashboardIcon name={item.icon} size={19} /></span>
      <span>{item.label}</span>
    </Link>;
  };
  const logout = () => {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      storage.removeItem("jwt");
      storage.removeItem("role");
    }
    window.dispatchEvent(new Event("auth-change"));
    router.replace("/");
  };

  return <div className={`account-shell account-${isShop ? "seller" : "buyer"}`}>
    <aside className="account-sidebar" aria-label={isShop ? "Seller account" : "Buyer account"} aria-busy={session.status === "loading"}>
      <nav className="account-sidebar-nav" aria-label={isShop ? "Seller navigation" : "Buyer navigation"}>
        {items.map(renderLink)}
        {renderLink({ href: "/shop", label: "Marketplace", icon: "shop" })}
        {renderLink({ href: "/profile#account-details", label: "Account details", icon: "user" })}
      </nav>
      <button type="button" className="account-logout" onClick={logout} aria-label="Log out"><DashboardIcon name="logout" size={18} /><span>Log out</span></button>
    </aside>
    <div className="account-main">{children}</div>
  </div>;
}
