"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../lib/api";
import { getProductImage } from "../lib/catalog";
import { getStoredCart, saveCart } from "../shopData";
import "../commerce.css";
import "./checkout.css";

// Used only until /api/settings/public answers (the server computes the real total anyway).
const DEFAULT_SETTINGS = { freeShippingThreshold: 75, flatShippingFee: 6.95, allowGuestCheckout: true };

const money = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value) || 0);

const getUnitPrice = (item) =>
  item.discountPrice != null && Number(item.discountPrice) < Number(item.price)
    ? Number(item.discountPrice)
    : Number(item.price) || 0;

function Icon({ name, size = 18 }) {
  const paths = {
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0 1 16 0v1" /></>,
    pin: <><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" /></>,
    wallet: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M3 10h18M16 15h2" /></>,
    cash: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 9v.01M18 15v.01" /></>,
    card: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></>,
    lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
    truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
    back: <path d="M19 12H5m6-6-6 6 6 6" />,
    check: <path d="m5 12 5 5L20 7" />,
    bag: <><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function Section({ step, icon, title, description, children }) {
  return (
    <section className="ck-card" aria-labelledby={`ck-step-${step}`}>
      <header className="ck-card-heading">
        <span className="ck-card-icon"><Icon name={icon} /></span>
        <div>
          <span className="ck-card-step">Step {step}</span>
          <h2 id={`ck-step-${step}`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

function Field({ id, label, wide, optional, ...input }) {
  return (
    <div className={`ck-field${wide ? " is-wide" : ""}`}>
      <label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>
      <input id={id} name={id} {...input} />
    </div>
  );
}

export default function Checkout() {
  const [status, setStatus] = useState("loading");
  const [cart, setCart] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [email, setEmail] = useState("");
  const [isSignedIn] = useState(() => Boolean(getToken()));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderReference, setOrderReference] = useState("");

  useEffect(() => {
    const storedCart = getStoredCart();
    const signedIn = Boolean(getToken());
    apiRequest(API_ENDPOINTS.cart)
      .then((data) => setCart(Array.isArray(data) ? data : data?.items || storedCart))
      .catch(() => setCart(storedCart))
      .finally(() => setStatus((current) => (current === "loading" ? "ready" : current)));
    apiRequest("/api/settings/public", { skipAuth: true })
      .then((data) => setSettings((current) => ({ ...current, ...data })))
      .catch(() => {});
    if (signedIn) {
      apiRequest(API_ENDPOINTS.user)
        .then((account) => setEmail((current) => current || account?.email || ""))
        .catch(() => {});
    }
  }, []);

  const itemCount = cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  const subtotal = cart.reduce((sum, item) => sum + getUnitPrice(item) * (Number(item.quantity) || 1), 0);
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const shipping = subtotal === 0 || (threshold > 0 && subtotal >= threshold) ? 0 : Number(settings.flatShippingFee) || 0;
  const total = subtotal + shipping;
  const remaining = Math.max(0, threshold - subtotal);
  const progress = threshold > 0 ? Math.min(100, Math.round((subtotal / threshold) * 100)) : 100;
  const guestBlocked = !isSignedIn && settings.allowGuestCheckout === false;

  const submitOrder = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const orderRequest = {
      method: "POST",
      body: JSON.stringify({
        items: cart.map((item) => ({ productId: item.productId || item.id, quantity: item.quantity })),
        total,
        paymentMethod: "cod",
        shippingAddress: {
          fullName: String(formData.get("fullName") || "").trim(),
          email: String(formData.get("email") || "").trim(),
          phone: String(formData.get("phone") || "").trim(),
          address: String(formData.get("address") || "").trim(),
          city: String(formData.get("city") || "").trim(),
          postcode: String(formData.get("postcode") || "").trim(),
        },
      }),
    };

    let response;
    try {
      response = await apiRequest(API_ENDPOINTS.orders, orderRequest);
    } catch (requestError) {
      if (requestError.status !== 401) {
        setError(requestError.message || "Could not place your order.");
        setSubmitting(false);
        return;
      }
      try {
        response = await apiRequest(API_ENDPOINTS.orders, { ...orderRequest, skipAuth: true });
      } catch (guestRequestError) {
        setError(guestRequestError.message || "Could not place your order.");
        setSubmitting(false);
        return;
      }
    }

    setOrderReference(response?.orderReference || response?.id || "");
    saveCart([]);
    setSubmitting(false);
    setStatus("complete");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (status === "loading") {
    return (
      <main className="commerce-page ck-page">
        <div className="ck-shell ck-loading" role="status">
          <span className="ck-sr-only">Loading checkout…</span>
          <div className="ck-skeleton ck-skeleton-title" />
          <div className="ck-layout">
            <div className="ck-skeleton ck-skeleton-block" />
            <div className="ck-skeleton ck-skeleton-block" />
          </div>
        </div>
      </main>
    );
  }

  if (status === "complete") {
    return (
      <main className="commerce-page ck-page">
        <div className="ck-shell">
          <div className="ck-success">
            <span className="ck-success-icon"><Icon name="check" size={30} /></span>
            <p className="ck-eyebrow">Thank you for your order</p>
            <h1>It&apos;s on its way.</h1>
            <p>The shop will start preparing your order shortly. Please keep <strong>{money(total)}</strong> ready in cash for the delivery.</p>
            {orderReference && (
              <div className="ck-reference">
                <span>Order reference</span>
                <strong>#{orderReference}</strong>
              </div>
            )}
            <div className="ck-success-actions">
              <Link href="/orders" className="ck-button">Track my order</Link>
              <Link href="/shop" className="ck-button is-light">Continue shopping</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="commerce-page ck-page">
        <div className="ck-shell">
          <div className="ck-empty">
            <span className="ck-success-icon is-muted"><Icon name="bag" size={28} /></span>
            <p className="ck-eyebrow">Your bag is waiting</p>
            <h1>Your cart is empty</h1>
            <p>Add something lovely from the community before checking out.</p>
            <Link href="/shop" className="ck-button">Explore products</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="commerce-page ck-page">
      <div className="ck-shell">
        <div className="ck-top">
          <Link href="/cart" className="ck-back"><Icon name="back" size={16} /> Back to cart</Link>
          <ol className="ck-progress" aria-label="Checkout progress">
            <li className="is-done"><span><Icon name="check" size={12} /></span>Cart</li>
            <li className="is-active" aria-current="step"><span>2</span>Details</li>
            <li><span>3</span>Confirmation</li>
          </ol>
        </div>
        <header className="ck-heading">
          <p className="ck-eyebrow">Checkout</p>
          <h1>Complete your order</h1>
          <p>{itemCount} {itemCount === 1 ? "item" : "items"} · pay in cash when it arrives</p>
        </header>

        <form className="ck-layout" onSubmit={submitOrder}>
          <div className="ck-main">
            {guestBlocked && (
              <p className="ck-alert" role="alert">
                Guest checkout is turned off. <Link href="/authentication/login">Sign in</Link> to place your order.
              </p>
            )}

            <Section step={1} icon="user" title="Contact information" description="We'll use this to reach you about your delivery.">
              <div className="ck-grid">
                <Field id="fullName" label="Full name" wide autoComplete="name" placeholder="Your full name" required maxLength={120} />
                <Field id="phone" label="Phone number" type="tel" autoComplete="tel" placeholder="+880 1XXX-XXXXXX" required
                  pattern="[0-9+()\-\s]{6,20}" title="Enter a valid phone number" />
                <Field id="email" label="Email address" optional type="email" autoComplete="email" placeholder="you@example.com"
                  value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
            </Section>

            <Section step={2} icon="pin" title="Delivery address" description="Where should we bring your order?">
              <div className="ck-grid">
                <Field id="address" label="Street address" wide autoComplete="street-address" placeholder="House, road, area" required maxLength={255} />
                <Field id="city" label="City" autoComplete="address-level2" placeholder="Dhaka" required maxLength={100} />
                <Field id="postcode" label="Postcode" autoComplete="postal-code" placeholder="1207" required maxLength={20} />
              </div>
            </Section>

            <Section step={3} icon="wallet" title="Payment method">
              <div className="ck-payments" role="radiogroup" aria-label="Payment method">
                <label className="ck-payment is-selected">
                  <input type="radio" name="paymentMethod" value="cod" defaultChecked />
                  <span className="ck-payment-icon"><Icon name="cash" size={20} /></span>
                  <span className="ck-payment-copy">
                    <strong>Cash on delivery</strong>
                    <small>Pay in cash when your order arrives</small>
                  </span>
                  <span className="ck-payment-check"><Icon name="check" size={13} /></span>
                </label>
                <label className="ck-payment is-disabled" aria-disabled="true">
                  <input type="radio" name="paymentMethod" value="online" disabled />
                  <span className="ck-payment-icon"><Icon name="card" size={20} /></span>
                  <span className="ck-payment-copy">
                    <strong>Online payment</strong>
                    <small>Cards and mobile banking</small>
                  </span>
                  <span className="ck-soon">Coming soon</span>
                </label>
              </div>
            </Section>
          </div>

          <aside className="ck-summary" aria-label="Order summary">
            <div className="ck-summary-heading">
              <h2>Order summary</h2>
              <span>{itemCount} {itemCount === 1 ? "item" : "items"}</span>
            </div>
            <ul className="ck-items">
              {cart.map((item, index) => {
                const image = getProductImage(item);
                const quantity = Number(item.quantity) || 1;
                return (
                  <li key={item.id ?? item.productId ?? index}>
                    <span className="ck-thumb">
                      {image
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={image} alt="" />
                        : <Icon name="bag" size={20} />}
                      <b>{quantity}</b>
                    </span>
                    <span className="ck-item-copy">
                      <strong>{item.name || "Product"}</strong>
                      {item.shop && <small>{typeof item.shop === "string" ? item.shop : item.shop.shopname || item.shop.name}</small>}
                    </span>
                    <strong className="ck-item-price">{money(getUnitPrice(item) * quantity)}</strong>
                  </li>
                );
              })}
            </ul>

            {threshold > 0 && (
              <div className="ck-free">
                <p><Icon name="truck" size={16} />
                  {remaining > 0 ? <>Add <strong>{money(remaining)}</strong> more for free delivery</> : "You unlocked free delivery"}
                </p>
                <span className="ck-free-bar"><span style={{ width: `${progress}%` }} /></span>
              </div>
            )}

            <dl className="ck-totals">
              <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
              <div><dt>Delivery</dt><dd>{shipping === 0 ? <span className="ck-free-tag">Free</span> : money(shipping)}</dd></div>
              <div className="ck-total"><dt>Total</dt><dd>{money(total)}</dd></div>
            </dl>

            {error && <p className="ck-alert" role="alert">{error}</p>}

            <button type="submit" className="ck-button ck-submit" disabled={submitting || guestBlocked}>
              {submitting ? "Placing your order…" : <>Place order · {money(total)}</>}
            </button>
            <p className="ck-cod-note">You&apos;ll pay <strong>{money(total)}</strong> in cash to the delivery person.</p>
            <ul className="ck-assurance">
              <li><Icon name="lock" size={14} /> Secure checkout</li>
              <li><Icon name="truck" size={14} /> Tracked delivery</li>
            </ul>
          </aside>
        </form>
      </div>
    </main>
  );
}

/*
Request: POST /api/orders (Authorization: Bearer <jwt> optional for guests)
{ "items": [{ "productId": 1, "quantity": 2 }], "total": 96, "paymentMethod": "cod",
  "shippingAddress": { "fullName": "Maya", "email": "", "phone": "...", "address": "...", "city": "...", "postcode": "..." } }
Response: { "id": 1048, "orderReference": "...", "status": "PENDING", "total": 96 }
Online payment is shown but disabled until a payment gateway is integrated.
*/
