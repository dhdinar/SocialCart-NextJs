"use client";

import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import { normalizeRole } from "../../lib/auth";
import PostCard from "../../social/PostCard";

function normalizeUsername(value) {
  return String(value || "").replace(/^@/, "").toLowerCase();
}

export default function ShopPosts({ username }) {
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    // The backend exposes all posts here; shop profiles use the owner's username.
    apiRequest(API_ENDPOINTS.posts)
      .then((data) => {
        if (!active) return;
        const allPosts = Array.isArray(data) ? data : data.posts;
        if (!Array.isArray(allPosts)) {
          throw new Error("Unable to load shop posts. Please try again.");
        }
        setPosts(allPosts.filter((post) =>
          normalizeRole(post.author?.role) === "SHOP" &&
          normalizeUsername(post.author?.username) === normalizeUsername(username),
        ));
        setStatus("ready");
      })
      .catch((cause) => {
        if (!active) return;
        setError(cause.message || "Unable to load shop posts. Please try again.");
        setStatus("error");
      });

    return () => { active = false; };
  }, [username, attempt]);

  if (status === "loading") {
    return <div className="shop-products-loading" role="status">Loading posts...</div>;
  }

  if (status === "error") {
    return (
      <div className="shop-empty">
        <div role="alert"><h3>Could not load posts</h3><p>{error}</p></div>
        <div className="shop-pagination">
          <button type="button" onClick={() => {
            setStatus("loading");
            setError("");
            setAttempt((current) => current + 1);
          }}>Try again</button>
        </div>
      </div>
    );
  }

  if (!posts.length) {
    return <div className="shop-empty"><h3>No posts yet</h3><p>This shop has not shared any posts.</p></div>;
  }

  return (
    <div className="post-list shop-posts-feed">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onChange={(updated) => setPosts((current) => current.map((item) => item.id === updated.id ? updated : item))}
          onDelete={(id) => setPosts((current) => current.filter((item) => item.id !== id))}
        />
      ))}
    </div>
  );
}
