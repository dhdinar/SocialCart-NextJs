"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import "../commerce.css";

const fallback = {
  users: 2840,
  shops: 184,
  reports: 7,
  newShops: 12,
  productReports: 4,
  reviewReports: 3,
};

export default function Admin() {
  const [dashboard, setDashboard] = useState(fallback);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.adminDashboard)
      .then((data) => setDashboard({ ...fallback, ...data }))
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Platform control</p>
            <h1>Admin overview</h1>
          </div>
          <div>
            <p>Keep the SocialCart community healthy, useful, and welcoming.</p>
            <Link href="/admin/categories" className="commerce-button">Manage categories</Link>
          </div>
        </div>
        <div className="simple-grid">
          <div className="stat-card">
            <span>Active users</span>
            <strong>{dashboard.users}</strong>
          </div>
          <div className="stat-card">
            <span>Shops</span>
            <strong>{dashboard.shops}</strong>
          </div>
          <div className="stat-card">
            <span>Reports to review</span>
            <strong>{dashboard.reports}</strong>
          </div>
        </div>
        <div className="dashboard-card" style={{ marginTop: 22 }}>
          <h2>Needs attention</h2>
          <div className="dashboard-list">
            <div>
              <span>New shop applications</span>
              <strong>{dashboard.newShops}</strong>
            </div>
            <div>
              <span>Product reports</span>
              <strong>{dashboard.productReports}</strong>
            </div>
            <div>
              <span>Review reports</span>
              <strong>{dashboard.reviewReports}</strong>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

/*
Request: GET /api/admin/dashboard (Authorization: Bearer <jwt>)
Response: { "users": 2840, "shops": 184, "reports": 7, "newShops": 12, "productReports": 4, "reviewReports": 3 }
*/
