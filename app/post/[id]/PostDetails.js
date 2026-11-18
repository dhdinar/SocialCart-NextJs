"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import PostCard from "../../social/PostCard";
import "../../page.css";
import "../../social/social.css";

export default function PostDetails() {
  const { id } = useParams();
  const router = useRouter();
  const [post, setPost] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    apiRequest(API_ENDPOINTS.post(id))
      .then((data) => {
        if (active) {
          setPost(data.post || data);
          setState("ready");
        }
      })
      .catch((cause) => {
        if (active) {
          setError(cause.message || "Unable to load this post.");
          setState("error");
        }
      });
    return () => { active = false; };
  }, [id]);

  if (state === "loading") return <main className="home-page"><div className="home-layout"><div className="post-card" role="status">Loading post…</div></div></main>;
  if (state === "error") return <main className="home-page"><div className="home-layout"><div className="empty-state" role="alert"><h1>Post unavailable</h1><p>{error}</p><Link href="/" className="commerce-button">Back to discover</Link></div></div></main>;
  return <main className="post-details-page"><div className="post-details-shell"><div className="post-details-heading"><Link href="/" className="post-back-link">← Back to discover</Link><p className="eyebrow">Post details</p><h1>One community find, up close.</h1><p>Explore the full story, products, and conversation around this post.</p></div><PostCard key={post.id} post={post} onChange={setPost} onDelete={() => router.push("/")} initialCommentsOpen /><Link href="/" className="post-back-link">← Back to discover</Link></div></main>;
}
