"use client";

import { useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getErrorMessage } from "../lib/catalog";

const fieldLabels = {
  email: "Email",
  currentPassword: "Current password",
  newPassword: "New password",
};

function readErrors(cause, fallback) {
  const errors = cause?.data?.errors;
  if (errors && typeof errors === "object" && !Array.isArray(errors)) {
    return Object.entries(errors).map(([field, text]) => `${fieldLabels[field] || field} ${text}.`).join(" ");
  }
  return getErrorMessage(cause, fallback);
}

function Feedback({ message }) {
  if (!message) return null;
  return (
    <p className={`profile-form-message is-${message.tone}`} role={message.tone === "error" ? "alert" : "status"}>
      {message.text}
    </p>
  );
}

function EmailForm({ email, onSaved }) {
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState(email || "");
  const [message, setMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const next = value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
      setMessage({ tone: "error", text: "Enter a valid email address." });
      return;
    }
    setIsSaving(true);
    setMessage(null);
    try {
      const account = await apiRequest(API_ENDPOINTS.user, { method: "PUT", body: JSON.stringify({ email: next }) });
      setIsOpen(false);
      setMessage({ tone: "success", text: "Email updated." });
      onSaved?.(account);
    } catch (cause) {
      setMessage({ tone: "error", text: readErrors(cause, "Could not update your email.") });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="profile-settings-row">
        <div><strong>Email address</strong><small>{email || "Not provided"}</small></div>
        <button type="button" className="profile-text-button" onClick={() => { setValue(email || ""); setMessage(null); setIsOpen(true); }}>
          Change
        </button>
        <Feedback message={message} />
      </div>
    );
  }

  return (
    <form className="profile-settings-form" onSubmit={submit} noValidate>
      <label htmlFor="account-email">New email address</label>
      <input id="account-email" type="email" autoComplete="email" value={value} required
        onChange={(event) => setValue(event.target.value)} />
      <Feedback message={message} />
      <div className="profile-settings-actions">
        <button type="submit" className="profile-button" disabled={isSaving || value.trim() === email}>
          {isSaving ? "Saving…" : "Save email"}
        </button>
        <button type="button" className="profile-button profile-button-outline" disabled={isSaving} onClick={() => setIsOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

const emptyPasswords = { currentPassword: "", newPassword: "", confirmPassword: "" };

function PasswordForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState(emptyPasswords);
  const [message, setMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const update = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!values.currentPassword) return setMessage({ tone: "error", text: "Enter your current password." });
    if (values.newPassword.length < 8) return setMessage({ tone: "error", text: "New password must be at least 8 characters." });
    if (values.newPassword.length > 72) return setMessage({ tone: "error", text: "New password must be at most 72 characters." });
    if (values.newPassword !== values.confirmPassword) return setMessage({ tone: "error", text: "The new passwords do not match." });
    setIsSaving(true);
    setMessage(null);
    try {
      await apiRequest(API_ENDPOINTS.userPassword, {
        method: "PUT",
        body: JSON.stringify({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
      });
      setValues(emptyPasswords);
      setIsOpen(false);
      setMessage({ tone: "success", text: "Password updated." });
    } catch (cause) {
      setMessage({ tone: "error", text: readErrors(cause, "Could not update your password.") });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="profile-settings-row">
        <div><strong>Password</strong><small>Use at least 8 characters.</small></div>
        <button type="button" className="profile-text-button" onClick={() => { setMessage(null); setIsOpen(true); }}>Change</button>
        <Feedback message={message} />
      </div>
    );
  }

  return (
    <form className="profile-settings-form" onSubmit={submit} noValidate>
      <label htmlFor="account-current-password">Current password</label>
      <input id="account-current-password" name="currentPassword" type="password" autoComplete="current-password"
        value={values.currentPassword} onChange={update} required />
      <label htmlFor="account-new-password">New password</label>
      <input id="account-new-password" name="newPassword" type="password" autoComplete="new-password"
        minLength={8} maxLength={72} value={values.newPassword} onChange={update} required />
      <label htmlFor="account-confirm-password">Confirm new password</label>
      <input id="account-confirm-password" name="confirmPassword" type="password" autoComplete="new-password"
        value={values.confirmPassword} onChange={update} required />
      <Feedback message={message} />
      <div className="profile-settings-actions">
        <button type="submit" className="profile-button" disabled={isSaving}>{isSaving ? "Saving…" : "Update password"}</button>
        <button type="button" className="profile-button profile-button-outline" disabled={isSaving}
          onClick={() => { setValues(emptyPasswords); setIsOpen(false); }}>Cancel</button>
      </div>
    </form>
  );
}

/** Editable part of "Account details", shared by buyer and seller dashboards. */
export default function AccountSettings({ email, onSaved }) {
  return (
    <div className="profile-settings" aria-label="Sign-in settings">
      <EmailForm email={email} onSaved={onSaved} />
      <PasswordForm />
    </div>
  );
}
