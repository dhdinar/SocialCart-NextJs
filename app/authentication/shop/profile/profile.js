"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../../lib/api";
import { getErrorMessage } from "../../../lib/catalog";
import "../../../commerce.css";
import "./profile.css";

const fields = [
  { name: "shopname", label: "Shop name", required: true, maxLength: 100, wide: true },
  { name: "description", label: "About your shop", textarea: true, maxLength: 1000, wide: true },
  { name: "logoUrl", label: "Logo image URL", type: "url", placeholder: "https://…" },
  { name: "coverUrl", label: "Cover image URL", type: "url", placeholder: "https://…" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "website", label: "Website", type: "url", placeholder: "https://…" },
  { name: "address", label: "Street address", wide: true },
  { name: "city", label: "City" },
  { name: "state", label: "State / region" },
  { name: "postalCode", label: "Postal code" },
  { name: "country", label: "Country" },
];

const emptyForm = Object.fromEntries(fields.map(({ name }) => [name, ""]));

const statusCopy = {
  PENDING: "Your shop is waiting for approval. Products stay hidden from the marketplace until then.",
  SUSPENDED: "Your shop is suspended. Products are hidden from the marketplace.",
  REJECTED: "Your shop was not approved. Products are hidden from the marketplace.",
};

function toForm(shop) {
  return Object.fromEntries(fields.map(({ name }) => [name, shop?.[name] ?? ""]));
}

export default function SellerProfile() {
  const [shop, setShop] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loadState, setLoadState] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(API_ENDPOINTS.myShop, { signal: controller.signal })
      .then((data) => {
        const next = data?.shop || data;
        setShop(next);
        setForm(toForm(next));
        setLoadState("ready");
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setLoadError(cause.status === 404
          ? "This account does not have a shop yet."
          : getErrorMessage(cause, "Could not load your shop."));
        setLoadState("error");
      });
    return () => controller.abort();
  }, [attempt]);

  const isDirty = shop != null && fields.some(({ name }) => (form[name] ?? "") !== (shop[name] ?? ""));

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setMessage(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.shopname.trim()) {
      setErrors({ shopname: "is required" });
      return;
    }
    setIsSaving(true);
    setMessage(null);
    setErrors({});
    try {
      const saved = await apiRequest(API_ENDPOINTS.myShop, {
        method: "PUT",
        body: JSON.stringify(Object.fromEntries(
          Object.entries(form).map(([key, value]) => [key, String(value).trim() || null]),
        )),
      });
      const next = { ...shop, ...saved };
      setShop(next);
      setForm(toForm(next));
      setMessage({ tone: "success", text: "Shop details saved." });
    } catch (cause) {
      const fieldErrors = cause.data?.errors;
      if (fieldErrors && typeof fieldErrors === "object" && !Array.isArray(fieldErrors)) {
        setErrors(fieldErrors);
        setMessage({ tone: "error", text: "Please fix the highlighted fields." });
      } else {
        setMessage({ tone: "error", text: getErrorMessage(cause, "Could not save your shop.") });
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (loadState === "loading") {
    return <main className="commerce-page"><div className="commerce-shell empty-state" role="status"><p>Loading your shop…</p></div></main>;
  }

  if (loadState === "error") {
    return (
      <main className="commerce-page">
        <div className="commerce-shell empty-state" role="alert">
          <p>{loadError}</p>
          <button type="button" className="commerce-button light" onClick={() => { setLoadState("loading"); setAttempt((value) => value + 1); }}>Try again</button>
        </div>
      </main>
    );
  }

  const status = shop?.status || "APPROVED";
  const logo = /^https?:\/\//i.test(form.logoUrl) ? form.logoUrl : "";
  const cover = /^https?:\/\//i.test(form.coverUrl) ? form.coverUrl : "";

  return (
    <main className="commerce-page shop-settings-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Shop settings</p>
            <h1>{shop?.shopname || "Your shop"}</h1>
            <p>What buyers see on your public shop page.</p>
          </div>
          {shop?.username && (
            <Link href={`/shops/${encodeURIComponent(shop.username)}`} className="commerce-button">View public page</Link>
          )}
        </div>

        {statusCopy[status] && (
          <p className="shop-settings-notice" role="status">
            {statusCopy[status]}{shop?.statusReason && <> Reason: {shop.statusReason}</>}
          </p>
        )}

        <div className="shop-settings-layout">
          <form className="form-panel" onSubmit={submit} noValidate>
            <h2>Shop details</h2>
            <div className="form-grid">
              {fields.map(({ name, label, textarea, wide, required, ...input }) => {
                const error = errors[name];
                const props = {
                  id: `shop-${name}`,
                  name,
                  value: form[name],
                  onChange: update,
                  required,
                  "aria-invalid": error ? true : undefined,
                  "aria-describedby": error ? `shop-${name}-error` : undefined,
                  ...input,
                };
                return (
                  <div className={`form-field${wide ? " wide" : ""}`} key={name}>
                    <label htmlFor={props.id}>{label}{required && " *"}</label>
                    {textarea ? <textarea {...props} /> : <input {...props} />}
                    {name === "description" && <small className="shop-settings-hint">{form.description.length}/1000</small>}
                    {error && <small className="form-error" id={`shop-${name}-error`}>{label} {error}</small>}
                  </div>
                );
              })}
            </div>
            {message && (
              <p className={message.tone === "error" ? "form-error" : "shop-settings-success"} role={message.tone === "error" ? "alert" : "status"}>
                {message.text}
              </p>
            )}
            <div className="shop-settings-actions">
              <button type="submit" className="commerce-button" disabled={isSaving || !isDirty}>
                {isSaving ? "Saving…" : "Save changes"}
              </button>
              <button type="button" className="commerce-button light" disabled={isSaving || !isDirty}
                onClick={() => { setForm(toForm(shop)); setErrors({}); setMessage(null); }}>
                Discard
              </button>
            </div>
          </form>

          <aside className="shop-settings-preview" aria-label="Public page preview">
            <div className="shop-settings-cover" style={cover ? { backgroundImage: `url("${cover.replace(/"/g, "%22")}")` } : undefined} />
            <div className="shop-settings-body">
              <span className="shop-settings-logo">
                {logo
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={logo} alt="" />
                  : (form.shopname.trim() || "S").slice(0, 1).toUpperCase()}
              </span>
              <strong>{form.shopname.trim() || "Your shop"}{shop?.verified && <span className="shop-settings-verified"> ✓ Verified</span>}</strong>
              <p>{form.description.trim() || "Add a short description so buyers know what you sell."}</p>
              <dl>
                <div><dt>Products</dt><dd>{shop?.totalProducts ?? 0}</dd></div>
                <div><dt>Followers</dt><dd>{shop?.followersCount ?? 0}</dd></div>
                <div><dt>Status</dt><dd>{status.charAt(0) + status.slice(1).toLowerCase()}</dd></div>
              </dl>
              {[form.city, form.country].some((value) => value.trim()) && (
                <p className="shop-settings-meta">📍 {[form.city, form.country].map((value) => value.trim()).filter(Boolean).join(", ")}</p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
