"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import useAccountSession from "../components/account/useAccountSession";
import useShopFollow from "../lib/useShopFollow";
import { FOLLOW_CHANGE_EVENT, getFollowedShops } from "../lib/shopFollows";
import "../commerce.css";

function FollowedShop({ shop }) {
  const follow = useShopFollow(shop.username);
  return (
    <div className="dashboard-card">
      <h2><Link href={`/shops/${encodeURIComponent(shop.username)}`}>{shop.shopName || shop.username}</Link></h2>
      <p>@{shop.username}{shop.description && <> · {shop.description}</>}</p>
      <p>{follow.followersCount ?? shop.followersCount ?? 0} followers</p>
      <Link href={`/shops/${encodeURIComponent(shop.username)}`} className="commerce-button light">Visit shop</Link>
      <button type="button" className="commerce-button light" disabled={follow.busy} aria-pressed={follow.following} onClick={follow.toggle}>
        {follow.status === "updating" ? "Updating…" : follow.status === "error" ? "Retry" : follow.following ? "Unfollow" : "Follow"}
      </button>
      {follow.error && <p className="form-error" role="alert">{follow.error}</p>}
    </div>
  );
}

function FollowedShops() {
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getFollowedShops({ page, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (page > 0 && !data.content.length) {
          setPage(page - 1);
          return;
        }
        setResource({ status: "ready", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResource({ status: "error", error: error.message });
      });
    return () => controller.abort();
  }, [page, attempt]);

  useEffect(() => {
    const refresh = () => {
      setResource({ status: "loading" });
      setPage(0);
      setAttempt((value) => value + 1);
    };
    window.addEventListener(FOLLOW_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, refresh);
  }, []);

  const changePage = (next) => {
    setResource({ status: "loading" });
    setPage(next);
  };

  if (resource.status === "loading") return <p role="status">Loading followed shops…</p>;
  if (resource.status === "error") return <div role="alert"><p>{resource.error}</p><button type="button" className="commerce-button" onClick={() => { setResource({ status: "loading" }); setAttempt((value) => value + 1); }}>Try again</button></div>;
  if (!resource.data.content.length) return <div className="dashboard-card"><h2>No followed shops yet</h2><p>Follow a shop from its profile or posts to see it here.</p><Link href="/shop" className="commerce-button">Discover shops</Link></div>;
  return <>
    <p>{resource.data.totalElements} shops followed</p>
    <div className="simple-grid">{resource.data.content.map((shop) => <FollowedShop key={shop.shopId} shop={shop} />)}</div>
    {resource.data.totalPages > 1 && <nav className="section-heading" aria-label="Followed shop pages" style={{ marginTop: 22 }}>
      <button type="button" className="commerce-button light" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
      <span>Page {page + 1} of {resource.data.totalPages}</span>
      <button type="button" className="commerce-button light" disabled={resource.data.last || page + 1 >= resource.data.totalPages} onClick={() => changePage(page + 1)}>Next</button>
    </nav>}
  </>;
}

export default function Following() {
  const session = useAccountSession();
  return (
    <main className="commerce-page account-following-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div><p className="commerce-eyebrow">Your shops</p><h1>Following</h1></div>
          <p>New posts and products from the shops you chose to keep close.</p>
        </div>
        {session.status === "loading" ? <p role="status">Loading your account…</p>
          : session.status === "anonymous" ? <div className="dashboard-card"><p>Log in to see the shops you follow.</p><Link href="/authentication/login" className="commerce-button">Log in</Link></div>
          : <FollowedShops key={session.sessionKey} />}
      </div>
    </main>
  );
}
