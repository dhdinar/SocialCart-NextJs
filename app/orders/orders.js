"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import "../commerce.css";

const fallbackOrders = [
  { id: "SC-1048", status: "Preparing", total: 48 },
  { id: "SC-1032", status: "Delivered", total: 32 },
];

export default function Orders() {
  const [orders, setOrders] = useState(fallbackOrders);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.orders)
      .then((data) =>
        setOrders(Array.isArray(data) ? data : data.orders || fallbackOrders),
      )
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Your purchases</p>
            <h1>Orders</h1>
          </div>
          <p>Keep track of every small-shop order in one simple place.</p>
        </div>
        <div className="dashboard-card">
          <div className="dashboard-list">
            {orders.map((order) => (
              <div key={order.id}>
                <span>Order #{order.id}</span>
                <strong>
                  {order.status} · ${order.total}
                </strong>
              </div>
            ))}
          </div>
          <Link
            href="/shop"
            className="commerce-button light"
            style={{ marginTop: 22 }}
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </main>
  );
}

/*
Request: GET /api/orders (Authorization: Bearer <jwt>)
Response: { "orders": [{ "id": "SC-1048", "status": "PREPARING", "total": 48, "createdAt": "2026-10-02" }] }
*/
