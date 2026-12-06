"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getToken } from "../../lib/api";
import { getIdentity } from "../../lib/auth";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener("auth-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("auth-change", callback);
  };
}

function getSnapshot() {
  const token = getToken();
  if (!token) return "";
  const role = window.localStorage.getItem("role") || window.sessionStorage.getItem("role") || "";
  return JSON.stringify({ token, role });
}

function getServerSnapshot() {
  return null;
}

export default function useAccountSession() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return useMemo(() => {
    if (snapshot === null) return { status: "loading", identity: null, sessionKey: "" };
    if (!snapshot) return { status: "anonymous", identity: null, sessionKey: "" };
    const { token, role } = JSON.parse(snapshot);
    return {
      status: "authenticated",
      identity: getIdentity(token, role),
      sessionKey: snapshot,
    };
  }, [snapshot]);
}
