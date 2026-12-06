"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FOLLOW_CHANGE_EVENT, getShopFollowers, shopHandle } from "../../lib/shopFollows";
import { userProfileHref } from "../../lib/userProfile";

export default function ShopFollowers({ username }) {
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getShopFollowers(username, { page, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResource({ status: "ready", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResource({ status: "error", error: error.message });
      });
    return () => controller.abort();
  }, [username, page, attempt]);

  useEffect(() => {
    const refresh = (event) => {
      if (shopHandle(event.detail.shopUsername).toLowerCase() !== shopHandle(username).toLowerCase()) return;
      setResource({ status: "loading" });
      setPage(0);
      setAttempt((value) => value + 1);
    };
    window.addEventListener(FOLLOW_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, refresh);
  }, [username]);

  const changePage = (next) => {
    setResource({ status: "loading" });
    setPage(next);
  };

  return (
    <section className="shop-products-section" aria-label="Shop followers">
      <div className="shop-products-header"><h2>Shop followers</h2></div>
      {resource.status === "loading" ? <p role="status">Loading followers…</p>
        : resource.status === "error" ? <div role="alert"><p>{resource.error}</p><button type="button" className="shop-outline-btn" onClick={() => { setResource({ status: "loading" }); setAttempt((value) => value + 1); }}>Try again</button></div>
        : <>
          {resource.data.content.length ? <ul className="shop-followers-list">
            {resource.data.content.map((follower) => <li key={follower.userId}>
              <Link href={userProfileHref(follower.username)}><strong>@{follower.username}</strong></Link>
              {follower.followedAt && <span>Followed {new Date(follower.followedAt).toLocaleDateString("en-US")}</span>}
            </li>)}
          </ul> : <p>No followers yet.</p>}
          {resource.data.totalPages > 1 && <nav className="shop-pagination" aria-label="Follower pages">
            <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
            <span>Page {page + 1} of {resource.data.totalPages}</span>
            <button type="button" disabled={resource.data.last || page + 1 >= resource.data.totalPages} onClick={() => changePage(page + 1)}>Next</button>
          </nav>}
        </>}
    </section>
  );
}
