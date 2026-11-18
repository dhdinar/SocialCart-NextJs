"use client";

import { useEffect, useRef, useState } from "react";
import useAccountSession from "../components/account/useAccountSession";
import {
  FOLLOW_CHANGE_EVENT, getShopFollowStatus, getShopFollowersCount,
  setShopFollowing, shopHandle,
} from "./shopFollows";

export default function useShopFollow(username, { publicCount = false } = {}) {
  const session = useAccountSession();
  const handle = shopHandle(username);
  const key = JSON.stringify([handle, session.sessionKey]);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);
  const currentKey = useRef(key);

  useEffect(() => {
    currentKey.current = key;
    pending.current = false;
    if (!handle || session.status === "loading") return;
    let active = true;
    let changed = false;
    const onChange = (event) => {
      if (shopHandle(event.detail.shopUsername).toLowerCase() !== handle.toLowerCase()) return;
      changed = true;
      setResult({ key, status: "ready", error: "", ...event.detail });
    };
    window.addEventListener(FOLLOW_CHANGE_EVENT, onChange);
    if (publicCount && session.status === "authenticated") {
      getShopFollowersCount(handle).then((data) => {
        if (active && !changed) setResult((current) => ({
          ...(current?.key === key ? current : { status: "loading" }),
          key, followersCount: data.followersCount,
        }));
      }).catch(() => { /* The authenticated status response also includes the count. */ });
    }
    const request = session.status === "authenticated"
      ? getShopFollowStatus(handle)
      : publicCount ? getShopFollowersCount(handle) : Promise.resolve({ following: false });
    request.then((data) => {
      if (active && !changed) setResult({ key, status: "ready", error: "", ...data });
    }).catch((error) => {
      if (active && !changed) setResult((current) => ({
        ...(current?.key === key ? current : {}), key, status: "error", error: error.message,
      }));
    });
    return () => {
      active = false;
      window.removeEventListener(FOLLOW_CHANGE_EVENT, onChange);
    };
  }, [handle, key, publicCount, session.status, attempt]);

  const state = result?.key === key ? result : { status: "loading", following: false };
  const retry = () => {
    setResult(null);
    setAttempt((value) => value + 1);
  };
  const toggle = async () => {
    if (pending.current || !handle) return;
    if (state.status === "error") return retry();
    if (session.status !== "authenticated") {
      setResult({ ...state, key, error: "Please log in to follow this shop." });
      return;
    }
    if (state.status !== "ready") return;
    pending.current = true;
    setResult({ ...state, key, status: "updating", error: "" });
    try {
      const data = await setShopFollowing(handle, !state.following);
      if (currentKey.current === key) setResult({ ...state, ...data, key, status: "ready", error: "" });
    } catch (error) {
      if (currentKey.current === key) setResult({ ...state, key, status: "ready", error: error.message });
    } finally {
      if (currentKey.current === key) pending.current = false;
    }
  };

  return {
    ...state, following: Boolean(state.following), toggle, retry,
    busy: state.status === "loading" || state.status === "updating",
    authenticated: session.status === "authenticated",
  };
}
