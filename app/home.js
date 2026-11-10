"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "./lib/api";
import { products } from "./shopData";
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

export default function Home() {
  const [posts, setPosts] = useState(fallbackPosts);
  const [filter, setFilter] = useState("for-you");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser] = useState(currentUserId);
  const [following, setFollowing] = useState([]);

  useEffect(() => {
    let active = true;
    apiRequest(`${API_ENDPOINTS.feed}?filter=${filter}`)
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
    let active = true;
    apiRequest(API_ENDPOINTS.following)
      .then((data) => {
        if (!active) return;
        const followed = Array.isArray(data)
          ? data
          : data.people || data.following || data.shops || [];
        setFollowing(followed.slice(0, 3));
      })
      .catch(() => {
        if (active) setFollowing([]);
      });
    return () => { active = false; };
  }, []);

  const visiblePosts = useMemo(() => posts, [posts]);
  const updatePost = (updated) => setPosts((current) => current.map((post) => post.id === updated.id ? updated : post));
  const deletePost = (id) => setPosts((current) => current.filter((post) => post.id !== id));

  return (
    <main className="home-page">
      <div className="home-layout">
        <section className="feed-column">
          <div className="feed-intro">
            <div><p className="eyebrow">SocialCart community</p><h1>Find things to buy</h1></div>
            <Link href="/social/create" className="create-button">+ Create post</Link>
          </div>
          {error && <p className="intro-copy" role="status">{error}</p>}
          <div className="feed-heading">
            <h2>Discover</h2>
            <div className="social-tabs" role="tablist" aria-label="Feed filters">
              {[["for-you", "For you"], ["following", "Following"], ["latest", "Latest"]].map(([value, label]) => <button key={value} type="button" className={`social-tab ${filter === value ? "active" : ""}`} onClick={() => setFilter(value)}>{label}</button>)}
            </div>
          </div>
          <div className="post-list">
            {loading ? [1, 2].map((item) => <div className="post-card" key={item} aria-label="Loading post"><div className="post-header"><span className="avatar" /><div><strong>Loading post…</strong><span>Finding community updates</span></div></div><div className="post-image" /></div>) : visiblePosts.length ? visiblePosts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onChange={updatePost} onDelete={deletePost} />) : <div className="empty-state"><h2>No posts yet</h2><p>Follow shops and people to see their latest finds here.</p><Link href="/social/create" className="commerce-button">Create the first post</Link></div>}
          </div>
        </section>
        <aside className="home-sidebar">
          <div className="sidebar-block welcome-block"><p className="eyebrow">SocialCart community</p><h2>Good finds are better together.</h2><p>Follow people with your taste and build a cart from the things they love.</p><Link href="/following" className="dark-button">Explore community <span>→</span></Link></div>
          <div className="sidebar-block followed-block">
            <div className="sidebar-heading"><h3>Following</h3><Link href="/following">Show more</Link></div>
            {following.length > 0 ? (
              <div className="shop-list">
                {following.map((person, index) => {
                  const name = person.shopname || person.shopName || person.name || person.username || "Community member";
                  const username = person.username || person.handle || "";
                  return (
                    <div className="shop-row" key={person.id || username || name}>
                      <span className={`shop-mark mark-${(index % 3) + 1}`}>{name.slice(0, 1).toUpperCase()}</span>
                      <div><strong>{name}</strong><span>{username ? `@${username.replace(/^@/, "")}` : "SocialCart member"}</span></div>
                    </div>
                  );
                })}
              </div>
            ) : <p className="following-empty">Follow shops and people to see them here.</p>}
          </div>
          <div className="sidebar-block community-note"><span className="note-icon">✦</span><div><strong>Shop small, thoughtfully.</strong><p>Every purchase supports a real person behind the product.</p></div></div>
        </aside>
      </div>
    </main>
  );
}
