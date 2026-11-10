"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import PostCard from "../PostCard";
import "../../page.css";
import "../social.css";

export default function MyPosts() {
  const [posts, setPosts] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`${API_ENDPOINTS.posts}?mine=true`)
      .then((data) => active && setPosts(Array.isArray(data) ? data : data.posts || []))
      .catch((cause) => active && setError(cause.message || "Unable to load your posts."))
      .finally(() => active && setState("ready"));
    return () => { active = false; };
  }, []);

  return <main className="home-page"><div className="home-layout"><section className="feed-column"><div className="feed-intro"><div><p className="eyebrow">Your community</p><h1>My posts</h1></div><Link href="/social/create" className="create-button">+ Create post</Link></div>{state === "loading" && <p role="status">Loading your posts…</p>}{error && <p className="form-error" role="alert">{error}</p>}{state === "ready" && !posts.length && !error && <div className="empty-state"><h2>No posts yet</h2><p>Share your first discovery with the community.</p></div>}<div className="post-list">{posts.map((post) => <PostCard key={post.id} post={post} onChange={(updated) => setPosts((current) => current.map((item) => item.id === updated.id ? updated : item))} onDelete={(id) => setPosts((current) => current.filter((item) => item.id !== id))} />)}</div></section></div></main>;
}
