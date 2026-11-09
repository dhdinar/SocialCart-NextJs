"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getProductImage } from "../lib/catalog";
import { getStoredCart, saveCart } from "../shopData";
import "../commerce.css";

export default function Checkout() {
  const [complete, setComplete] = useState(false);
  const [orderReference, setOrderReference] = useState("");
  const [cart, setCart] = useState([]);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const storedCart = getStoredCart();
    apiRequest(API_ENDPOINTS.cart)
      .then((data) => setCart(Array.isArray(data) ? data : data.items || storedCart))
      .catch(() => setCart(storedCart));
  }, []);

  const getUnitPrice = (item) =>
    item.discountPrice != null &&
    Number(item.discountPrice) < Number(item.price)
      ? Number(item.discountPrice)
      : Number(item.price);
  const subtotal = cart.reduce(
    (sum, item) => sum + getUnitPrice(item) * item.quantity,
    0,
  );
  const shipping = subtotal === 0 || subtotal >= 75 ? 0 : 6.95;
  const total = subtotal + shipping;
  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const orderRequest = {
      method: "POST",
      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item.productId || item.id,
          quantity: item.quantity,
        })),
        total,
        paymentMethod,
        shippingAddress: {
          fullName: formData.get("fullName"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          address: formData.get("address"),
          city: formData.get("city"),
          postcode: formData.get("postcode"),
        },
      }),
    };

    try {
      const response = await apiRequest(API_ENDPOINTS.orders, orderRequest);
      setOrderReference(response?.orderReference || response?.id || "");
    } catch (requestError) {
      if (requestError.status !== 401) {
        setError(requestError.message || "Could not place order.");
        setSubmitting(false);
        return;
      }

      try {
        const response = await apiRequest(API_ENDPOINTS.orders, {
          ...orderRequest,
          skipAuth: true,
        });
        setOrderReference(response?.orderReference || response?.id || "");
      } catch (guestRequestError) {
        setError(guestRequestError.message || "Could not place order.");
        setSubmitting(false);
        return;
      }
    }

    saveCart([]);
    setSubmitting(false);
    setComplete(true);
  };
  if (complete)
    return (
      <main className="commerce-page">
        <div className="commerce-shell">
          <div className="order-success">
            <div className="order-success-icon" aria-hidden="true">✓</div>
            <p className="commerce-eyebrow">Thank you for your order</p>
            <h1>It&apos;s on its way.</h1>
            <p className="order-success-copy">
              We&apos;ve received your order and the shop will start preparing it shortly.
            </p>
            {orderReference && (
              <div className="order-reference">
                <span>Order reference</span>
                <strong>#{orderReference}</strong>
              </div>
            )}
            <div className="order-success-actions">
              <Link href="/shop" className="commerce-button">
                Continue shopping
              </Link>
              <Link href="/orders" className="commerce-button light">
                View my orders
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  if (!cart.length)
    return (
      <main className="commerce-page">
        <div className="commerce-shell">
          <div className="empty-state checkout-empty">
            <p className="commerce-eyebrow">Your bag is waiting</p>
            <h1>Your cart is empty</h1>
            <p>Add something lovely from the community before checking out.</p>
            <Link href="/shop" className="commerce-button">
              Explore products
            </Link>
          </div>
        </div>
      </main>
    );
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div>
            <h1>Complete your order</h1>
          </div>
          <Link href="/cart" className="checkout-back-link">← Back to cart</Link>
        </div>
        <div className="checkout-progress" aria-label="Checkout progress">
          <span className="active"><b>1</b> Details</span>
          <i />
          <span><b>2</b> Payment</span>
          <i />
          <span><b>3</b> Confirmation</span>
        </div>
        <form className="checkout-layout" onSubmit={submitOrder}>
          <div className="checkout-form">
            {error && <p className="auth-alert alert-error">{error}</p>}
            <section className="checkout-section">
              <div className="checkout-section-heading">
                <span className="checkout-step">01</span>
                <div>
                  <h2>Contact information</h2>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-field wide">
                  <label htmlFor="fullName">Full name</label>
                  <input id="fullName" name="fullName" autoComplete="name" placeholder="dh dinarr" required />
                </div>
                <div className="form-field wide">
                  <label htmlFor="email">Email address</label>
                  <input id="email" name="email" type="email" autoComplete="email" placeholder="dhdinar@google.com (optional)" />
                </div>
                <div className="form-field wide">
                  <label htmlFor="phone">Phone number</label>
                  <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+880 175537----" required />
                </div>
              </div>
            </section>
            <section className="checkout-section">
              <div className="checkout-section-heading">
                <span className="checkout-step">02</span>
                <div>
                  <h2>Shipping address</h2>
        
                </div>
              </div>
              <div className="form-grid">
                <div className="form-field wide">
                  <label htmlFor="address">Street address</label>
                  <input id="address" name="address" autoComplete="street-address" placeholder="House number and street name" required />
                </div>
                <div className="form-field">
                  <label htmlFor="city">City</label>
                  <input id="city" name="city" autoComplete="address-level2" placeholder="Dhaka" required />
                </div>
                <div className="form-field">
                  <label htmlFor="postcode">Postcode</label>
                  <input id="postcode" name="postcode" autoComplete="postal-code" placeholder="1207" required />
                </div>
              </div>
            </section>
            <section className="checkout-section">
              <div className="checkout-section-heading">
                <span className="checkout-step">03</span>
                <div>
                  <h2>Payment</h2>
                  <p>Your payment details are protected.</p>
                </div>
              </div>
              <div className="payment-options" role="radiogroup" aria-label="Payment method">
                <button
                  type="button"
                  className={`payment-option ${paymentMethod === "online" ? "selected" : ""}`}
                  onClick={() => setPaymentMethod("online")}
                  role="radio"
                  aria-checked={paymentMethod === "online"}
                >
                  <span className="payment-icon">✦</span>
                  <span><strong>Online payment</strong><small>Cards and mobile banking supported</small></span>
                  <span className="payment-check">✓</span>
                </button>
                <button
                  type="button"
                  className={`payment-option ${paymentMethod === "cod" ? "selected" : ""}`}
                  onClick={() => setPaymentMethod("cod")}
                  role="radio"
                  aria-checked={paymentMethod === "cod"}
                >
                  <span className="payment-icon cod-icon">৳</span>
                  <span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span>
                  <span className="payment-check">✓</span>
                </button>
              </div>
            </section>
            <button type="submit" className="commerce-button checkout-submit" disabled={submitting}>
              {submitting ? "Placing your order…" : `Place order · $${total.toFixed(2)}`}
            </button>
            <p className="checkout-assurance">🔒 Secure checkout <span>•</span> No account required <span>•</span> Free returns within 7 days</p>
          </div>
          <aside className="checkout-summary">
            <div className="summary-heading">
              <h2>Your order</h2>
              <span>{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span>
            </div>
            <div className="checkout-items">
              {cart.map((item) => (
                <div className="checkout-item" key={item.id}>
                  <div className="checkout-item-image-wrap">
                    <img src={getProductImage(item)} alt="" className="checkout-item-image" />
                    <span>{item.quantity}</span>
                  </div>
                  <div className="checkout-item-info">
                    <strong>{item.name}</strong>
                    <small>{item.shop}</small>
                  </div>
                  <strong>${(getUnitPrice(item) * item.quantity).toFixed(2)}</strong>
                </div>
              ))}
            </div>
            <div className="checkout-totals">
              <div><span>Subtotal</span><strong>${subtotal.toFixed(2)}</strong></div>
              <div><span>Delivery</span><strong>{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</strong></div>
              <div className="checkout-grand-total"><span>Total</span><strong>${total.toFixed(2)}</strong></div>
            </div>
            <div className="free-shipping-note">
              <span>✦</span>
              <p>{shipping === 0 ? "You unlocked free delivery." : `Add $${(75 - subtotal).toFixed(2)} more for free delivery.`}</p>
            </div>
          </aside>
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
