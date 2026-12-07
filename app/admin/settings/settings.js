"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { getErrorMessage } from "../../lib/catalog";
import { ADMIN_API, requestWithDemo } from "../_lib/adminApi";
import { getDemoSettings, saveDemoSettings } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import { DemoNotice, ErrorState, InlineNotice, PageHeader, formatDateTime } from "../_components/AdminUi";

const SECTIONS = [
  {
    id: "general",
    title: "General",
    description: "How the marketplace introduces itself.",
    fields: [
      { key: "marketplaceName", label: "Marketplace name", type: "text", required: true },
      { key: "supportEmail", label: "Support email", type: "email", required: true, help: "Shown in order emails and the footer." },
      { key: "currency", label: "Currency", type: "select", options: ["USD", "BDT", "EUR", "GBP"], help: "Prices across the storefront use this currency." },
    ],
  },
  {
    id: "checkout",
    title: "Checkout & fees",
    description: "Shipping applied to every order. OrderService uses these instead of its hard-coded 75.00 / 6.95.",
    fields: [
      { key: "freeShippingThreshold", label: "Free shipping from", type: "number", prefix: "$", step: "0.01", help: "Orders at or above this subtotal ship free." },
      { key: "flatShippingFee", label: "Flat shipping fee", type: "number", prefix: "$", step: "0.01", help: "Charged below the free-shipping threshold." },
      { key: "allowGuestCheckout", label: "Guest checkout", type: "switch", help: "Let shoppers order without creating an account (Orders.user stays empty)." },
    ],
  },
  {
    id: "moderation",
    title: "Moderation",
    description: "Rules that keep the community healthy.",
    fields: [
      { key: "autoHideReportThreshold", label: "Auto-hide content after", type: "number", suffix: "reports", step: "1", help: "Hidden until an admin reviews it. 0 turns this off." },
      { key: "lowStockThreshold", label: "Low-stock threshold", type: "number", suffix: "items", step: "1", help: "Products at or below this count are flagged." },
      { key: "requireShopApproval", label: "Review new shops", type: "switch", help: "New shops stay hidden until an admin approves them." },
    ],
  },
  {
    id: "access",
    title: "Access",
    description: "Who can join and use SocialCart.",
    fields: [
      { key: "allowRegistrations", label: "Buyer sign-ups", type: "switch", help: "Allow new buyer accounts." },
      { key: "allowShopRegistrations", label: "Shop registrations", type: "switch", help: "Allow new sellers to open a shop." },
      { key: "maintenanceMode", label: "Maintenance mode", type: "switch", help: "Everyone except admins sees the maintenance message instead of the site." },
      { key: "maintenanceMessage", label: "Maintenance message", type: "textarea", wide: true },
    ],
  },
];

const FIELDS = SECTIONS.flatMap((section) => section.fields);

function sameSettings(left, right) {
  return FIELDS.every((field) => String(left?.[field.key] ?? "") === String(right?.[field.key] ?? ""));
}

function Field({ field, value, onChange }) {
  const id = `setting-${field.key}`;
  if (field.type === "switch") {
    return (
      <div className="adm-switch-row">
        <div>
          <strong id={`${id}-label`}>{field.label}</strong>
          {field.help && <small>{field.help}</small>}
        </div>
        <span className="adm-switch">
          <input id={id} type="checkbox" role="switch" aria-labelledby={`${id}-label`} checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
          <span aria-hidden="true" />
        </span>
      </div>
    );
  }
  const input = field.type === "select" ? (
    <select id={id} value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
      {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  ) : field.type === "textarea" ? (
    <textarea id={id} rows={3} value={value ?? ""} onChange={(event) => onChange(event.target.value)} />
  ) : (
    <input
      id={id}
      type={field.type}
      value={value ?? ""}
      min={field.type === "number" ? 0 : undefined}
      max={field.max}
      step={field.step}
      required={field.required}
      onChange={(event) => onChange(field.type === "number" ? (event.target.value === "" ? "" : Number(event.target.value)) : event.target.value)}
    />
  );
  return (
    <div className={`adm-field ${field.wide ? "is-wide" : ""}`}>
      <label htmlFor={id}><span>{field.label}</span></label>
      {field.prefix || field.suffix ? (
        <span className="adm-field-affix">
          {field.prefix && <b>{field.prefix}</b>}
          {input}
          {field.suffix && <b>{field.suffix}</b>}
        </span>
      ) : input}
      {field.help && <small>{field.help}</small>}
    </div>
  );
}

export default function Settings() {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();
  const [state, setState] = useState({ status: "loading", saved: null, source: "api", error: "" });
  const [draft, setDraft] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    requestWithDemo(ADMIN_API.settings, getDemoSettings)
      .then((result) => {
        if (!active) return;
        setState({ status: "ready", saved: result.data, source: result.source, error: result.error });
        setDraft(result.data);
      })
      .catch((cause) => {
        if (active) setState({ status: "error", saved: null, source: "api", error: getErrorMessage(cause, "Could not load settings.") });
      });
    return () => { active = false; };
  }, [attempt]);

  const dirty = draft && state.saved && !sameSettings(draft, state.saved);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async (event) => {
    event.preventDefault();
    if (!dirty) return;
    if (draft.maintenanceMode && !state.saved.maintenanceMode) {
      const answer = await confirm({
        title: "Turn on maintenance mode?",
        message: "Buyers and sellers will be locked out of SocialCart until you turn it off. Admins can still sign in.",
        confirmLabel: "Turn on",
        tone: "danger",
      });
      if (!answer) return;
    }
    setSaving(true);
    const result = await run({
      source: state.source,
      request: () => apiRequest(ADMIN_API.settings, { method: "PUT", body: JSON.stringify(draft) }),
      demo: () => saveDemoSettings(draft),
      success: "Settings saved.",
      failure: "Settings could not be saved.",
    });
    setSaving(false);
    if (result) {
      const next = result && typeof result === "object" ? { ...draft, ...result } : draft;
      setState((current) => ({ ...current, saved: next }));
      setDraft(next);
    }
  };

  if (state.status === "loading") {
    return (
      <div className="adm-page">
        <PageHeader eyebrow="System" title="Settings" />
        <div className="adm-overview-skeleton" role="status"><span className="adm-sr-only">Loading settings</span><span className="adm-skeleton adm-skeleton-card" /></div>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="adm-page">
        <PageHeader eyebrow="System" title="Settings" />
        <ErrorState message={state.error} onRetry={() => setAttempt((value) => value + 1)} />
      </div>
    );
  }

  const update = (key) => (value) => setDraft((current) => ({ ...current, [key]: value }));

  return (
    <form className="adm-page" onSubmit={save}>
      <PageHeader
        eyebrow="System"
        title="Settings"
        description={state.saved?.updatedAt
          ? `Platform-wide configuration. Last changed ${formatDateTime(state.saved.updatedAt)}${state.saved.updatedBy ? ` by ${state.saved.updatedBy}` : ""}.`
          : "Platform-wide configuration."}
      />
      <DemoNotice source={state.source} error={state.error} onRetry={() => setAttempt((value) => value + 1)} />
      {state.saved?.maintenanceMode && <InlineNotice tone="danger">Maintenance mode is on — the marketplace is closed to everyone except admins.</InlineNotice>}

      <div className="adm-settings">
        <nav className="adm-settings-nav" aria-label="Settings sections">
          {SECTIONS.map((section) => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
        </nav>
        <div className="adm-settings-sections">
          {SECTIONS.map((section) => {
            const inputs = section.fields.filter((field) => field.type !== "switch");
            const switches = section.fields.filter((field) => field.type === "switch");
            return (
              <section key={section.id} id={section.id} className="adm-card adm-settings-section" aria-labelledby={`${section.id}-title`}>
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                <p>{section.description}</p>
                {switches.length > 0 && (
                  <div style={{ marginBottom: inputs.length ? 18 : 0 }}>
                    {switches.map((field) => <Field key={field.key} field={field} value={draft[field.key]} onChange={update(field.key)} />)}
                  </div>
                )}
                {inputs.length > 0 && (
                  <div className="adm-form-grid">
                    {inputs.map((field) => <Field key={field.key} field={field} value={draft[field.key]} onChange={update(field.key)} />)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {dirty && (
        <div className="adm-savebar" role="region" aria-label="Unsaved changes">
          <span>You have unsaved changes.</span>
          <span style={{ display: "flex", gap: 8 }}>
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setDraft(state.saved)} disabled={saving}>Discard</button>
            <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
          </span>
        </div>
      )}
    </form>
  );
}

/*
Backend API used by this page
Full JSON: admin-api.md § Settings · new entity: entity.md § PlatformSettings
----------------------------------------------------------------------------
GET /api/admin/settings      (ADMIN)
  Response 200:
  {
    "marketplaceName": "SocialCart",
    "supportEmail": "support@socialcart.shop",
    "currency": "USD",
    "freeShippingThreshold": 75.00,     // OrderService and app/checkout/checkout.js hard-code 75.00 today
    "flatShippingFee": 6.95,            // ...and 6.95
    "lowStockThreshold": 5,
    "autoHideReportThreshold": 5,       // 0 = off
    "requireShopApproval": true,
    "allowGuestCheckout": true,
    "allowRegistrations": true,
    "allowShopRegistrations": true,
    "maintenanceMode": false,
    "maintenanceMessage": "We're making a few improvements and will be back shortly.",
    "updatedAt": "2026-11-28T12:00:00",
    "updatedBy": "admin"
  }
  Stored as a single PlatformSettings row (id = 1) seeded with these defaults.

PUT /api/admin/settings      (ADMIN)
  Body: the same object without updatedAt / updatedBy.
  Validate: numbers >= 0, valid email, currency in an allowed list.
  200 -> saved settings (new updatedAt / updatedBy).
  400 -> { "message": "Invalid settings", "errors": { "supportEmail": "must be a valid email" } }
  Enforce server-side: OrderService reads the shipping values; POST /api/orders without a
  user returns 403 when allowGuestCheckout is false; /auth/register and POST /api/shop honour
  allowRegistrations / allowShopRegistrations; ShopService saves new shops as PENDING when
  requireShopApproval is true; a filter returns 503 + maintenanceMessage to non-admins.

GET /api/settings/public     (PUBLIC — recommended)
  { "marketplaceName", "currency", "freeShippingThreshold", "flatShippingFee",
    "allowGuestCheckout", "allowRegistrations", "allowShopRegistrations",
    "maintenanceMode", "maintenanceMessage" }
  Lets checkout and sign-up stop hard-coding these values.
*/
