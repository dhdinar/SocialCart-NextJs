"use client";

import { useEffect } from "react";
import { CART_CHANGE_EVENT, CART_KEY, syncCartWithAccount } from "../../lib/cart";

/** Keeps the browser cart in step with the signed-in account's cart. Renders nothing. */
export default function CartSync() {
  useEffect(() => {
    void syncCartWithAccount();
    const sync = () => { void syncCartWithAccount(); };
    const onStorage = (event) => {
      if (event.key === "jwt" || event.key === null) sync();
      // Another tab changed the cart: let this tab's listeners refresh.
      if (event.key === CART_KEY) window.dispatchEvent(new Event(CART_CHANGE_EVENT));
    };
    window.addEventListener("auth-change", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("auth-change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return null;
}
