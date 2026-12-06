"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getProductImage } from "../lib/catalog";
import { getStoredCart, saveCart } from "../shopData";
import { accountHref } from "../profile/dashboardData";
import "../commerce.css";

export default function Cart() {
  const [cart, setCart] = useState([]);
  useEffect(() => {
    const storedCart = getStoredCart();
    setCart(storedCart);
    apiRequest(API_ENDPOINTS.cart)
      .then((data) =>
        setCart(Array.isArray(data) ? data : data.items || storedCart),
      )
      .catch(() => {});
  }, []);
  const updateQuantity = (id, change) => {
    const updated = cart
      .map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + change } : item,
      )
      .filter((item) => item.quantity > 0);
    setCart(updated);
    saveCart(updated);
    apiRequest(API_ENDPOINTS.cart, {
      method: "PUT",
      body: JSON.stringify({ items: updated }),
    }).catch(() => {});
  };
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div>
            <p className="commerce-eyebrow">Your picks</p>
            <h1>Your cart</h1>
          </div>
          <p>
            Everything you saved from the SocialCart community, in one place.
          </p>
        </div>
        {!cart.length ? (
          <div className="empty-state">
            <h2>Nothing here yet.</h2>
            <p>Start with a product from the community.</p>
            <Link href={accountHref("/shop")} className="commerce-button">
              Explore products
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-list">
              {cart.map((item) => (
                <div className="cart-row" key={item.id}>
                  <img className="cart-thumb" src={getProductImage(item)} alt="" />
                  <div className="cart-row-content">
                    <strong>{item.name}</strong>
                    <span>
                      {item.shop} · $
                      {item.discountPrice != null &&
                      Number(item.discountPrice) < Number(item.price)
                        ? item.discountPrice
                        : item.price}
                      {item.discountPrice != null &&
                        Number(item.discountPrice) < Number(item.price) && (
                          <> · <del>${item.price}</del></>
                        )}
                    </span>
                  </div>
                  <div className="quantity-controls">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                    >
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <aside className="summary-panel">
              <h2>Order summary</h2>
              <div className="summary-line">
                <span>Subtotal</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <Link href={accountHref("/checkout")} className="commerce-button full">
                Continue to checkout
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

/*
Request: GET /api/cart (Authorization: Bearer <jwt>)
Update: PUT /api/cart { "items": [{ "productId": "product-1", "quantity": 2 }] }
Response: { "items": [{ "id": "product-1", "name": "Morrow ceramic set", "price": 48, "quantity": 2, "image": "https://..." }] }
*/
