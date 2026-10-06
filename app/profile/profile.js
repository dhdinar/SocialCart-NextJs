"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../lib/api";
import "./profile.css";

function getStoredToken() {
  return (
    window.localStorage.getItem("jwt") ||
    window.sessionStorage.getItem("jwt")
  );
}

function getTokenClaims(token) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return {};

    const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(window.atob(normalizedPayload));
  } catch {
    return {};
  }
}

function normalizeRole(role) {
  if (Array.isArray(role)) return normalizeRole(role[0]);
  if (typeof role === "object" && role !== null) {
    return normalizeRole(role.name || role.authority || role.role || role.id);
  }
  return typeof role === "string"
    ? role.replace(/^ROLE_/, "").toUpperCase()
    : "";
}

let cachedToken;
let cachedProfile = null;

function getProfileFromStorage() {
  const token = getStoredToken();
  if (token === cachedToken) return cachedProfile;

  cachedToken = token;
  if (!token) {
    cachedProfile = null;
    return null;
  }

  const claims = getTokenClaims(token);
  const username = claims.username || claims.preferred_username || claims.sub;
  const role = normalizeRole(
    window.localStorage.getItem("role") ||
      window.sessionStorage.getItem("role") ||
      claims.role ||
      claims.roles ||
      claims.authorities ||
      claims.roleId,
  );

  cachedProfile = {
    username: username || "ShopFlare user",
    email: claims.email || "Not provided",
    role: role || "USER",
  };
  return cachedProfile;
}

function getServerProfile() {
  return null;
}

function subscribeToAuthChanges(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener("auth-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("auth-change", callback);
  };
}

export default function Profile() {
  const router = useRouter();
  const profile = useSyncExternalStore(
    subscribeToAuthChanges,
    getProfileFromStorage,
    getServerProfile,
  );
  const [apiProfile, setApiProfile] = useState(null);
  const isShop = profile?.role === "SHOP";

  useEffect(() => {
    if (profile === null) router.replace("/authentication/login");
  }, [profile, router]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    apiRequest(isShop ? API_ENDPOINTS.shops : API_ENDPOINTS.user)
      .then((data) => {
        setApiProfile(isShop ? data.shop || data : data);
      })
      .catch(() => {});
  }, [isShop]);

  if (!profile) return <main className="profile-page" aria-busy="true" />;

  const displayUsername =
    apiProfile?.username || apiProfile?.ownerUsername || profile.username;
  const displayEmail = apiProfile?.email || profile.email;
  const displayName = isShop
    ? apiProfile?.shopname || "Your shop profile"
    : displayUsername;
  return (
    <main className="profile-page">
      <section className="profile-shell" aria-labelledby="profile-title">
        <div className="profile-account-layout">
          <div className="profile-dashboard-layout">
            <div className="profile-content">
            <div className="profile-dashboard-card profile-summary-card">
              <div className="profile-summary">
                <div className="profile-avatar" aria-hidden="true">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h1 id="profile-title">{displayName}</h1>
                  <p>{isShop ? "Shop profile · Shop settings" : "Profile · Account settings"}</p>
                </div>
              </div>
              <Link href={isShop ? "/authentication/shop/profile" : "/profile"} className="profile-support">
                ♧ Online support
              </Link>
              <div className="profile-stat-row">
                <div><strong>0</strong><span>Unread messages</span></div>
                <div><strong>0</strong><span>{isShop ? "New inquiries" : "New quotes"}</span></div>
                <div><strong>0</strong><span>Coupons</span></div>
              </div>
            </div>

            <div className="profile-dashboard-card profile-complete-card">
              <h2>Complete your profile (0/2)</h2>
              <div className="profile-complete-grid">
                <Link href={isShop ? "/authentication/shop/profile" : "/profile"} className="profile-complete-item">
                  <span className="profile-card-icon">⌖</span>
                  <span><strong>{isShop ? "Add shop information" : "Add your address"}</strong><small>{isShop ? "Help customers learn about your shop" : "For free shipping on your first order"}</small></span>
                  <span className="profile-add-button">Add</span>
                </Link>
                <Link href="/cart" className="profile-complete-item">
                  <span className="profile-card-icon">▤</span>
                  <span><strong>Add a payment card</strong><small>Enjoy 0% fees on your first order</small></span>
                  <span className="profile-add-button">Add</span>
                </Link>
              </div>
            </div>

            <div className="profile-dashboard-card profile-orders-card">
              <div className="profile-section-heading">
                <h2>{isShop ? "Shop orders" : "Orders"}</h2>
                <Link href="/orders">View all ›</Link>
              </div>
              <div className="profile-order-tabs">
                <Link href="/orders" className="active">All</Link>
                <Link href="/orders">Confirming</Link>
                <Link href="/orders">Unpaid</Link>
                <Link href="/orders">Preparing to ship</Link>
                <Link href="/orders">Delivering</Link>
                <Link href="/orders">Refunds & after-sales</Link>
              </div>
              <p className="profile-empty-message">No orders yet</p>
            </div>

            <div className="profile-dashboard-card profile-actions-card">
              <h2>{isShop ? "Shop actions" : "Quick actions"}</h2>
              <div className="profile-actions">
                {isShop ? (
                  <>
                    <Link href="/seller" className="profile-action">
                      <span><strong>Seller dashboard</strong><small>Track sales, orders, and followers.</small></span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                    <Link href="/authentication/shop/product" className="profile-action">
                      <span><strong>Add a product</strong><small>Publish a new product to your shop.</small></span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                    <Link href="/authentication/shop/profile" className="profile-action">
                      <span><strong>Edit shop profile</strong><small>Update the details customers see.</small></span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/orders" className="profile-action">
                      <span><strong>Orders</strong><small>Review your purchases and delivery status.</small></span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                    <Link href="/cart" className="profile-action">
                      <span><strong>View cart</strong><small>Continue shopping with your saved items.</small></span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                    <Link href="/saved" className="profile-action">
                      <span><strong>Saved items</strong><small>Find products you want to revisit.</small></span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
            </div>
            <aside className="profile-dashboard-rail">
              <div className="profile-dashboard-card profile-rail-card">
                <h2>Favorites</h2>
                <div className="profile-rail-empty">
                  <span aria-hidden="true">♡</span>
                  <strong>No favorites yet</strong>
                  <Link href="/saved">Explore</Link>
                </div>
              </div>
              <div className="profile-dashboard-card profile-rail-card">
                <h2>Browsing history</h2>
                <div className="profile-rail-empty">
                  <span aria-hidden="true">□</span>
                  <strong>No history yet</strong>
                  <Link href="/shop">Explore</Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
