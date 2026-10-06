"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import "../commerce.css";

const fallback = {
  sales: 1248,
  orders: 32,
  followers: 486,
  message: "Your community is responding well to the ceramic set.",
};

export default function Seller() {
  const [dashboard, setDashboard] = useState(fallback);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.sellerDashboard)
      .then((data) => setDashboard({ ...fallback, ...data }))
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Seller space</p>
            <h1>Your shop</h1>
          </div>
          <Link href="/authentication/shop/product" className="commerce-button">
            + Add product
          </Link>
        </div>
        <div className="simple-grid">
          <div className="stat-card">
            <span>This month</span>
            <strong>${dashboard.sales}</strong>
          </div>
          <div className="stat-card">
            <span>Orders</span>
            <strong>{dashboard.orders}</strong>
          </div>
          <div className="stat-card">
            <span>Followers</span>
            <strong>{dashboard.followers}</strong>
          </div>
        </div>
        <div className="dashboard-card" style={{ marginTop: 22 }}>
          <h2>Shop activity</h2>
          <p>{dashboard.message}</p>
          <Link href="/" className="commerce-button light">
            Create a shop post
          </Link>
        </div>
      </div>
    </main>
  );
}

/*
Request: GET /api/seller/dashboard (Authorization: Bearer <jwt>)
Response: { "sales": 1248, "orders": 32, "followers": 486, "message": "..." }
*/
