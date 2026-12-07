"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { adminErrorMessage } from "../_lib/adminApi";
import { AdminIcon } from "./AdminUi";

const FeedbackContext = createContext(null);

function ConfirmDialog({ request, onClose }) {
  const { title, message, confirmLabel = "Confirm", tone = "default", reasonLabel, reasonRequired = false, reasonPlaceholder } = request.options;
  const [reason, setReason] = useState("");
  const firstFieldRef = useRef(null);
  const blocked = reasonRequired && !reason.trim();

  useEffect(() => {
    firstFieldRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="adm-modal-layer">
      <button type="button" className="adm-modal-backdrop" aria-label="Cancel" onClick={() => onClose(null)} />
      <form
        className="adm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="adm-confirm-title"
        aria-describedby="adm-confirm-message"
        onSubmit={(event) => {
          event.preventDefault();
          if (!blocked) onClose({ reason: reason.trim() });
        }}
      >
        <span className={`adm-modal-icon ${tone === "danger" ? "is-danger" : ""}`}>
          <AdminIcon name={tone === "danger" ? "alert" : "info"} size={20} />
        </span>
        <h2 id="adm-confirm-title">{title}</h2>
        {message && <p id="adm-confirm-message">{message}</p>}
        {reasonLabel && (
          <label className="adm-field">
            <span>{reasonLabel}{reasonRequired ? "" : " (optional)"}</span>
            <textarea
              ref={firstFieldRef}
              rows={3}
              value={reason}
              placeholder={reasonPlaceholder}
              onChange={(event) => setReason(event.target.value)}
              required={reasonRequired}
            />
          </label>
        )}
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => onClose(null)}>Cancel</button>
          <button
            ref={reasonLabel ? undefined : firstFieldRef}
            type="submit"
            className={`adm-btn ${tone === "danger" ? "adm-btn-danger" : "adm-btn-primary"}`}
            disabled={blocked}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminFeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmRequest, setConfirmRequest] = useState(null);
  const nextId = useRef(0);

  const dismiss = useCallback((toastId) => {
    setToasts((current) => current.filter((toast) => toast.id !== toastId));
  }, []);

  const notify = useCallback((message, tone = "success") => {
    nextId.current += 1;
    const toastId = nextId.current;
    setToasts((current) => [...current.slice(-3), { id: toastId, message, tone }]);
    window.setTimeout(() => dismiss(toastId), tone === "error" ? 7000 : 4500);
  }, [dismiss]);

  const pendingConfirm = useRef(null);

  const confirm = useCallback((options) => new Promise((resolve) => {
    pendingConfirm.current?.resolve(null);
    const request = { options, resolve };
    pendingConfirm.current = request;
    setConfirmRequest(request);
  }), []);

  const closeConfirm = useCallback((result) => {
    pendingConfirm.current?.resolve(result);
    pendingConfirm.current = null;
    setConfirmRequest(null);
  }, []);

  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {confirmRequest && <ConfirmDialog request={confirmRequest} onClose={closeConfirm} />}
      <div className="adm-toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`adm-toast adm-toast-${toast.tone}`}>
            <AdminIcon name={toast.tone === "error" ? "alert" : toast.tone === "info" ? "info" : "check"} size={18} />
            <p>{toast.message}</p>
            <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss notification">
              <AdminIcon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export function useAdminFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error("useAdminFeedback must be used inside AdminFeedbackProvider");
  return context;
}

/**
 * Runs an admin mutation.
 * - source "api":  awaits `request()`, toasts `success` or the API error.
 * - source "demo": runs `demo()` against the in-memory sample data only.
 * Resolves to the result (truthy) on success, or null on failure.
 */
export function useAdminAction() {
  const { notify } = useAdminFeedback();
  return useCallback(async ({ source, request, demo, success, failure }) => {
    try {
      if (source === "demo") {
        const result = demo ? demo() : true;
        notify(`${success} (Sample data — nothing was sent to the backend.)`, "info");
        return result ?? true;
      }
      const result = await request();
      notify(success, "success");
      return result ?? true;
    } catch (cause) {
      notify(adminErrorMessage(cause, failure || "That action could not be completed."), "error");
      return null;
    }
  }, [notify]);
}
