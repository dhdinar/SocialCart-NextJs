"use client";

import Link from "next/link";
import { useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getStoredCart, saveCart } from "../shopData";
import "../commerce.css";

export default function Checkout() {
  const [complete, setComplete] = useState(false);
  const [cart] = useState(getStoredCart);
  const [error, setError] = useState("");
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await apiRequest(API_ENDPOINTS.orders, {
        method: "POST",
        body: JSON.stringify({ items: cart, total }),
      });
      saveCart([]);
      setComplete(true);
    } catch (requestError) {
      setError(requestError.message || "Could not place order.");
    }
  };
  if (complete)
    return (
      <main className="commerce-page">
        <div className="commerce-shell">
          <div className="success-box">
            <h1>Order placed.</h1>
            <p>Thanks for supporting independent shops.</p>
            <Link href="/orders" className="commerce-button">
              View orders
            </Link>
          </div>
        </div>
      </main>
    );
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Almost yours</p>
            <h1>Checkout</h1>
          </div>
          <p>
            Total today: <strong>${total.toFixed(2)}</strong>
          </p>
        </div>
        <form className="form-panel" onSubmit={submitOrder}>
          <h2>Delivery details</h2>
          {error && <p className="auth-alert alert-error">{error}</p>}
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="name">Full name</label>
              <input id="name" required />
            </div>
            <div className="form-field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required />
            </div>
            <div className="form-field wide">
              <label htmlFor="address">Address</label>
              <input id="address" required />
            </div>
            <div className="form-field">
              <label htmlFor="city">City</label>
              <input id="city" required />
            </div>
            <div className="form-field">
              <label htmlFor="zip">Postcode</label>
              <input id="zip" required />
            </div>
          </div>
          <button
            type="submit"
            className="commerce-button"
            style={{ marginTop: 24 }}
          >
            Place order
          </button>
        </form>
      </div>
    </main>
  );
}

/*
Request: POST /api/orders (Authorization: Bearer <jwt>)
{ "items": [{ "productId": "product-1", "quantity": 2 }], "total": 96, "shippingAddress": { "fullName": "Maya", "address": "...", "city": "...", "postcode": "..." } }
Response: { "id": "order-1048", "status": "PENDING", "total": 96 }
*/
