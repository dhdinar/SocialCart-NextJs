"use client";

import Link from "next/link";
import useShopFollow from "../lib/useShopFollow";
import { shopHandle } from "../lib/shopFollows";

export default function PostShopIdentity({ name, username }) {
  const handle = shopHandle(username);
  const follow = useShopFollow(handle);

  return (
    <>
      <span className="post-shop-title">
        <strong><Link className="post-shop-link" href={`/shops/${encodeURIComponent(handle)}`}>{name}</Link></strong>
        <button
          type="button"
          className="post-shop-follow"
          aria-label={`${follow.following ? "Unfollow" : "Follow"} ${name}`}
          aria-pressed={follow.following}
          disabled={follow.busy}
          onClick={follow.toggle}
        >
          {follow.status === "updating" ? "Updating…" : follow.status === "error" ? "Retry" : follow.following ? "Following" : "Follow"}
        </button>
      </span>
      {follow.error && <span className="post-shop-follow-error" role="alert">{follow.error} {!follow.authenticated && <Link href="/authentication/login">Log in</Link>}</span>}
    </>
  );
}
