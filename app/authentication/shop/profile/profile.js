"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../../lib/api";
import "../../../commerce.css";

export default function SellerProfile() {
  const [shop, setShop] = useState(null);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.shops)
      .then((data) => setShop(data.shop || data))
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div><p className="commerce-eyebrow">Seller profile</p>
            <h1>{shop?.shopname || shop?.shopName || "Your shop profile"}</h1>
            <p>Your shop’s home on SocialCart.</p>
          </div>
          <Link href="/seller" className="commerce-button">Open seller dashboard</Link>
        </div>
        <section className="dashboard-card" style={{ marginBottom: 18 }}>
          <h2>About your shop</h2>
          <p className="intro-copy">{shop?.description || "Complete your shop profile so customers know who is behind the products."}</p>
        </section>
        {shop && <dl className="shop-details-grid">
          {[["Location", [shop.address, shop.city].filter(Boolean).join(", ")], ["Contact", [shop.phone, shop.email].filter(Boolean).join(" · ")]].filter(([, value]) => value).map(([label, value]) => <div className="shop-detail" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>}
      </div>
    </main>
  );
}

/*
Request: GET /api/shops/me (Authorization: Bearer <jwt>)
Response: { "shopname": "Morrow House", "description": "Handmade home objects", "ownerId": "user-1" }
*/
