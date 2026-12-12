"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "./lib/api";
import { products } from "./shopData";
import { FOLLOW_CHANGE_EVENT, getFollowedShops, getShopUsername } from "./lib/shopFollows";
import { getShopImage } from "./lib/catalog";
import useShopFollow from "./lib/useShopFollow";
import useAccountSession from "./components/account/useAccountSession";
import PostCard from "./social/PostCard";
import "./page.css";
import "./social/social.css";

const fallbackPosts = products.slice(0, 2).map((product, index) => ({
  id: `local-${product.id}`,
  productId: product.id,
  creator: product.shop,
  handle: product.shop.toLowerCase().replaceAll(" ", ""),
  time: index ? "5h" : "2h",
  avatar: product.shop.slice(0, 2).toUpperCase(),
  avatarColor: index ? "var(--theme-accent-hover)" : "var(--theme-accent)",
  image: product.image,
  caption: product.description,
  likes: 120 + index * 64,
  products: [{ ...product }],
}));

function currentUserId() {
  const token = getToken();
  try {
    return JSON.parse(atob(token.split(".")[1])).sub || "";
  } catch {
    return "";
  }
}

function FollowedShopPreview({ shop }) {
  const username = getShopUsername(shop);
  const name = shop.shopName || shop.shopname || shop.name || username || "Community shop";
  const href = username ? `/shops/${encodeURIComponent(username)}` : "/following";
  const logo = getShopImage(shop);
  const [failedLogo, setFailedLogo] = useState("");
  const follow = useShopFollow(username);
  const following = follow.status === "loading" || follow.following;
  const label = follow.status === "error" ? "Retry following status for" : following ? "Unfollow" : "Follow";

  return (
    <li className="shop-row">
      <Link href={href} className="shop-mark" aria-label={`Visit ${name}`}>
        <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        {logo && failedLogo !== logo && (
          <Image src={logo} alt="" width={42} height={42} unoptimized onError={() => setFailedLogo(logo)} />
        )}
      </Link>
      <Link href={href} className="sidebar-shop-info">
        <strong title={name}>{name}</strong>
        <span>{username ? `@${username}` : "SocialCart shop"}</span>
      </Link>
      <button
        type="button"
        className="sidebar-follow-button"
        onClick={follow.toggle}
        disabled={follow.busy || !username}
        aria-pressed={following}
        aria-busy={follow.status === "updating"}
        aria-label={`${label} ${name}`}
        title={`${label} ${name}`}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="7.5" r="3" />
          <path d="M2.5 20v-2a5.5 5.5 0 0 1 11-1" />
          {follow.status === "error" ? <path d="M18 8v5m0 3v.5" /> : following ? <path d="m14 12 2.5 2.5L22 9" /> : <path d="M18 8v8m-4-4h8" />}
        </svg>
      </button>
      {follow.error && <p className="sidebar-follow-error" role="alert">{follow.error}</p>}
    </li>
  );
}

export default function Home() {
  const [posts, setPosts] = useState(fallbackPosts);
  const [filter, setFilter] = useState("for-you");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser] = useState(currentUserId);
  const session = useAccountSession();
  const [followedResource, setFollowedResource] = useState(null);
  const following = followedResource?.key === session.sessionKey ? followedResource.shops : [];

  useEffect(() => {
    let active = true;
    // "For you" is ranked per user by the recommendation service; the other tabs stay chronological.
    const endpoint = filter === "for-you"
      ? `${API_ENDPOINTS.recommendedPosts}?limit=50`
      : `${API_ENDPOINTS.feed}?filter=${filter}`;
    apiRequest(endpoint)
      .then((data) => {
        if (!active) return;
        const nextPosts = Array.isArray(data) ? data : data.posts || [];
        setPosts(nextPosts.length ? nextPosts : []);
        setError("");
      })
      .catch((cause) => {
        if (active) setError(cause.message || "Showing the local preview while the backend is unavailable.");
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [filter]);

  useEffect(() => {
    if (session.status !== "authenticated") return;
    let active = true;
    let requestId = 0;
    const load = () => {
      const id = ++requestId;
      getFollowedShops({ size: 3 })
        .then((data) => {
          if (active && id === requestId) setFollowedResource({ key: session.sessionKey, shops: data.content, error: "" });
        })
        .catch((error) => {
          if (active && id === requestId) setFollowedResource({ key: session.sessionKey, shops: [], error: error.message });
        });
    };
    load();
    window.addEventListener(FOLLOW_CHANGE_EVENT, load);
    return () => { active = false; window.removeEventListener(FOLLOW_CHANGE_EVENT, load); };
  }, [session.status, session.sessionKey]);

  const visiblePosts = useMemo(() => posts, [posts]);
  const updatePost = (updated) => setPosts((current) => current.map((post) => post.id === updated.id ? updated : post));
  const deletePost = (id) => setPosts((current) => current.filter((post) => post.id !== id));

  return (
    <main className="home-page">
      <div className="home-layout">
        <section className="feed-column">
          <div className="feed-intro">
            <div><p className="eyebrow">SocialCart community</p><h1>Find things to buy</h1></div>
            <Link href="/post/create" className="create-button">+ Create post</Link>
          </div>
          {error && <p className="intro-copy" role="status">{error}</p>}
          <div className="feed-heading">
            <h2>Discover</h2>
            <div className="social-tabs" role="tablist" aria-label="Feed filters">
              {[["for-you", "For you"], ["following", "Following"], ["latest", "Latest"]].map(([value, label]) => <button key={value} type="button" className={`social-tab ${filter === value ? "active" : ""}`} onClick={() => setFilter(value)}>{label}</button>)}
            </div>
          </div>
          <div className="post-list">
            {loading ? [1, 2].map((item) => <div className="post-card" key={item} aria-label="Loading post"><div className="post-header"><span className="avatar" /><div><strong>Loading post…</strong><span>Finding community updates</span></div></div><div className="post-image" /></div>) : visiblePosts.length ? visiblePosts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onChange={updatePost} onDelete={deletePost} />) : <div className="empty-state"><h2>No posts yet</h2><p>Follow shops to see their latest finds here.</p><Link href="/post/create" className="commerce-button">Create the first post</Link></div>}
          </div>
        </section>
        <aside className="home-sidebar" aria-label="Community and followed shops">
          <section className="sidebar-block welcome-block" aria-labelledby="community-heading">
            <p className="eyebrow">SocialCart community</p>
            <h2 id="community-heading">Good finds are better together.</h2>
            <p></p>
            {/* Follow shops with your taste and build a cart from the things you love. */}
            <Link href="/following" className="dark-button">
              Explore community
              <span aria-hidden="true">→</span>
            </Link>
          </section>
          <section className="sidebar-block followed-block" aria-labelledby="sidebar-following-heading">
            <div className="sidebar-heading"><h3 id="sidebar-following-heading">Following</h3><Link href="/following">Show more</Link></div>
            {session.status === "loading" || (session.status === "authenticated" && followedResource?.key !== session.sessionKey) ? (
              <div className="sidebar-loading" role="status" aria-label="Loading followed shops">
                {[0, 1, 2].map((item) => <div className="sidebar-loading-row" key={item} aria-hidden="true"><span /><span /><span /></div>)}
              </div>
            ) : following.length > 0 ? (
              <ul className="shop-list">
                {following.map((shop) => <FollowedShopPreview key={shop.shopId || getShopUsername(shop)} shop={shop} />)}
              </ul>
            ) : <p className="following-empty">{followedResource?.key === session.sessionKey && followedResource.error ? <>{followedResource.error} <Link href="/following">Try again</Link></> : session.status === "authenticated" ? <>Your favorites belong here. <Link href="/shop">Find a shop to follow.</Link></> : <Link href="/authentication/login">Log in to see followed shops.</Link>}</p>}
          </section>
          <section className="sidebar-block community-note" aria-labelledby="shop-small-heading">
            <span className="note-icon" aria-hidden="true">✦</span>
            <div><strong id="shop-small-heading">Shop small, thoughtfully.</strong><p>Every purchase supports a real person behind the product.</p></div>
          </section>
        </aside>
      </div>
    </main>
  );
}
