"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "./lib/api";
import { products } from "./shopData";
import "./page.css";

const fallbackPosts = products.slice(0, 2).map((product, index) => ({
  id: `local-${product.id}`,
  productId: product.id,
  creator: product.shop,
  handle: `@${product.shop.toLowerCase().replaceAll(" ", "")}`,
  time: index ? "5h" : "2h",
  avatar: product.shop.slice(0, 2).toUpperCase(),
  avatarColor: index ? "var(--theme-accent-hover)" : "var(--theme-accent)",
  image: product.image,
  caption: product.description,
  likes: 120 + index * 64,
  product: product.name,
  price: `$${product.price}`,
  accent: index ? "var(--theme-surface-muted)" : "var(--theme-accent-soft)",
}));

export default function Home() {
  const [posts, setPosts] = useState(fallbackPosts);
  const [error, setError] = useState("");
  const [liked, setLiked] = useState([]);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.feed)
      .then((data) =>
        setPosts(Array.isArray(data) ? data : data.posts || fallbackPosts),
      )
      .catch(() =>
        setError("Showing the local preview while the backend is unavailable."),
      );
  }, []);
  return (
    <main className="home-page">
      <div className="home-layout">
        <section className="feed-column">
          <div className="feed-intro">
            <div>
              
              <h1>Find things to buy</h1>
              {/* <p className="intro-copy">
                Discover independent shops, thoughtful products, and people who
                love them.
              </p> */}
            </div>
            <Link href="/authentication/login" className="create-button">
              + Create post
            </Link>
          </div>
          {error && <p className="intro-copy">{error}</p>}
          <div className="feed-heading">
            <h2>For you</h2>
            <span className="sort-button">Latest</span>
          </div>
          <div className="post-list">
            {posts.map((post) => {
              const isLiked = liked.includes(post.id);
              return (
                <article className="post-card" key={post.id}>
                  <div className="post-header">
                    <span
                      className="avatar"
                      style={{ backgroundColor: post.avatarColor }}
                    >
                      {post.avatar}
                    </span>
                    <div>
                      <strong>{post.creator}</strong>
                      <span>
                        {post.handle} · {post.time}
                      </span>
                    </div>
                  </div>
                  <img
                    className="post-image"
                    src={post.image}
                    alt={post.product}
                  />
                  <div className="post-content">
                    <p>{post.caption}</p>
                    <button
                      type="button"
                      className={
                        isLiked ? "action-button active" : "action-button"
                      }
                      onClick={() =>
                        setLiked((current) =>
                          isLiked
                            ? current.filter((id) => id !== post.id)
                            : [...current, post.id],
                        )
                      }
                    >
                      {isLiked ? "♥" : "♡"} {post.likes + (isLiked ? 1 : 0)}
                    </button>
                    <Link
                      className="product-tag"
                      href={`/shop/product/${post.productId}`}
                    >
                      <div>
                        <span className="product-label">SHOP THE POST</span>
                        <strong>{post.product}</strong>
                        <span>{post.price}</span>
                      </div>
                      <span className="add-button">View product</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <aside className="home-sidebar">
          <div className="sidebar-block welcome-block">
            <p className="eyebrow">SocialCart community</p>
            <h2>Good finds are better together.</h2>
            <p>
              Follow people with your taste and build a cart from the things
              they love.
            </p>
            <Link href="/following" className="dark-button">
              Explore community <span>→</span>
            </Link>
          </div>
          <div className="sidebar-block community-note">
            <span className="note-icon">✦</span>
            <div>
              <strong>Shop small, thoughtfully.</strong>
              <p>Every purchase supports a real person behind the product.</p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

/*
Request: GET /api/feed (Authorization: Bearer <jwt>)
Response: { "posts": [{ "id": "post-1", "productId": "product-1", "creator": "Maya", "image": "https://...", "caption": "...", "likes": 120 }] }
*/
