"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import "./accountShell.css";

function getRole() {
  if (typeof window === "undefined") return "USER";
  const token =
    window.localStorage.getItem("jwt") ||
    window.sessionStorage.getItem("jwt");
  const storedRole =
    window.localStorage.getItem("role") ||
    window.sessionStorage.getItem("role");
  if (storedRole) return storedRole.replace(/^ROLE_/i, "").toUpperCase();
  if (!token) return "USER";

  try {
    const claims = JSON.parse(window.atob(token.split(".")[1]));
    const role = Array.isArray(claims.role) ? claims.role[0] : claims.role;
    return String(role || "USER").replace(/^ROLE_/i, "").toUpperCase();
  } catch {
    return "USER";
  }
}

export default function AccountShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState("USER");

  useEffect(() => {
    const updateRole = () => setRole(getRole());
    updateRole();
    window.addEventListener("storage", updateRole);
    window.addEventListener("auth-change", updateRole);
    return () => {
      window.removeEventListener("storage", updateRole);
      window.removeEventListener("auth-change", updateRole);
    };
  }, []);

  const isShop = role === "SHOP";
  const accountHref = (href) =>
    href === "/profile" ? href : `${href}?accountShell=true`;
  const items = isShop
    ? [
        { href: "/profile", label: "Dashboard", icon: "▦" },
        { href: "/seller", label: "Shop analytics", icon: "◫" },
        { href: "/authentication/shop/product", label: "Products", icon: "□" },
        { href: "/authentication/shop/profile", label: "Shop settings", icon: "⚙" },
        { href: "/orders", label: "Orders", icon: "▤" },
      ]
    : [
        { href: "/profile", label: "Dashboard", icon: "▦" },
        { href: "/orders", label: "Orders", icon: "▤" },
        { href: "/cart", label: "Payment", icon: "$" },
        { href: "/saved", label: "Saved & history", icon: "♡" },
        { href: "/following", label: "Following", icon: "♧" },
      ];

  const logout = () => {
    window.localStorage.removeItem("jwt");
    window.sessionStorage.removeItem("jwt");
    window.localStorage.removeItem("role");
    window.sessionStorage.removeItem("role");
    window.dispatchEvent(new Event("auth-change"));
    router.replace("/");
  };

  return (
    <div className="account-shell">
      <aside className="account-sidebar" aria-label="Account features">
        <p className="account-sidebar-title">Online trading</p>
        <nav className="account-sidebar-nav">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={accountHref(item.href)} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
                <span className="account-nav-icon" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
                <span className="account-nav-arrow" aria-hidden="true">›</span>
              </Link>
            );
          })}
        </nav>
        <p className="account-sidebar-title account-sidebar-section">Services</p>
        <nav className="account-sidebar-nav">
          <Link href={accountHref("/saved")}><span className="account-nav-icon">▣</span>Subscriptions</Link>
          <Link href={accountHref("/following")}><span className="account-nav-icon">♧</span>Logistics services</Link>
          <Link href={accountHref("/shop")}><span className="account-nav-icon">◇</span>More services</Link>
        </nav>
        <p className="account-sidebar-title account-sidebar-section">Settings</p>
        <Link href="/profile" className="account-settings-link">
          <span className="account-nav-icon">◎</span>Account settings
        </Link>
        <button type="button" className="account-logout" onClick={logout}>
          Log out
        </button>
      </aside>
      <div className="account-main">{children}</div>
    </div>
  );
}
