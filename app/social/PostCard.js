"use client";

import Link from "next/link";
import { useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../lib/api";
import { getProductImage } from "../lib/catalog";

function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function postImages(post) {
  const images = firstValue(post.images, post.imageUrls, post.media, post.image);
  if (Array.isArray(images)) return images.filter(Boolean);
  return images ? [images] : [];
}

function productsFor(post) {
  return firstValue(post.products, post.linkedProducts, post.product ? [post.product] : [], []);
}

function Icon({ name }) {
  const paths = {
    like: <><path d="M20.8 8.6c0 5.2-8.8 10.1-8.8 10.1S3.2 13.8 3.2 8.6A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.8 2.2Z" /></>,
    comment: <><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.7 8.7 0 0 1-3.1-.6L4 20l1.5-4A7.2 7.2 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" /></>,
    share: <><path d="m15 5 5 5-5 5" /><path d="M20 10H9a5 5 0 0 0-5 5v1" /></>,
    save: <><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-3.5L6 21V4.5Z" /></>,
  };
  return <svg className="post-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function uniquePostImages(post, products) {
  const images = postImages(post);
  const uniqueImages = images.filter(
    (image, index) =>
      images.findIndex(
        (candidate) => candidate.split("?")[0] === image.split("?")[0],
      ) === index,
  );
  const productImageUrls = products
    .map((product) => getProductImage(product))
    .filter(Boolean)
    .map((image) => image.split("?")[0]);
  return uniqueImages
    .filter((image) => !productImageUrls.includes(image.split("?")[0]))
    .slice(0, 1);
}

function ProductTile({ product, postId }) {
  const image = getProductImage(product);
  const price = product.discountPrice ?? product.price;

  return (
    <article className="social-product-card">
      <div className="social-product-media">
        <Link href={`/post/${postId}`} className="social-post-image-link" aria-label="View post details">
          {image ? <img src={image} alt={product.name || "Linked product"} loading="lazy" /> : <span className="shop-image-placeholder">No image</span>}
        </Link>
        <Link href={`/shop/product/${product.id}`} className="social-product-view">View Product ↗</Link>
      </div>
      <Link href={`/shop/product/${product.id}`} className="social-product-info-link">
        <div className="social-product-info">
          <strong>{product.name || "Product"}</strong>
          <span className="social-product-price">${price ?? "—"}</span>
        </div>
      </Link>
    </article>
  );
}

export default function PostCard({
  post,
  currentUser,
  onChange,
  onDelete,
  initialCommentsOpen = false,
}) {
  const [comments, setComments] = useState(post.comments || []);
  const [comment, setComment] = useState("");
  const [showComments, setShowComments] = useState(initialCommentsOpen);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authWarning, setAuthWarning] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [visibleComments, setVisibleComments] = useState(10);
  const [replyFor, setReplyFor] = useState("");
  const [replyText, setReplyText] = useState("");
  const products = productsFor(post);
  const images = uniquePostImages(post, products);
  const caption = post.caption || "";
  const author = firstValue(post.author, post.creator, post.user, {});
  const authorName = typeof author === "string" ? author : firstValue(author.name, author.username, "SocialCart member");
  const authorHandle = typeof author === "string" ? post.handle : firstValue(author.username, post.handle);
  const ownerId = firstValue(post.authorId, post.userId, author.id);
  const isOwner = currentUser && ownerId && String(ownerId) === String(currentUser);
  const liked = Boolean(post.likedByCurrentUser || post.isLiked);
  const saved = Boolean(post.savedByCurrentUser || post.isSaved);

  const updatePost = (changes) => onChange?.({ ...post, ...changes });
  const requireAuth = () => {
    if (getToken()) return true;
    setAuthWarning("Please log in to like, comment, or save posts.");
    return false;
  };
  const toggle = async (endpoint, field) => {
    if (!post.id || busy || !requireAuth()) return;
    setBusy(true);
    try {
      await apiRequest(endpoint(post.id), { method: "POST" });
      const active = field === "likedByCurrentUser" ? liked : saved;
      const changes = { [field]: !active };
      if (field === "likedByCurrentUser") {
        changes.likeCount = Math.max(0, Number(post.likeCount ?? post.likes ?? 0) + (active ? -1 : 1));
      }
      updatePost(changes);
    } catch (cause) {
      updatePost({ interactionError: cause.message || "This action is unavailable." });
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim() || !requireAuth()) return;
    try {
      const created = await apiRequest(API_ENDPOINTS.postComments(post.id), {
        method: "POST",
        body: JSON.stringify({ content: comment.trim() }),
      });
      setComments((current) => [...current, created.comment || created]);
      setComment("");
    } catch (cause) {
      updatePost({ interactionError: cause.message || "Comments are unavailable." });
    }
  };
  const deleteComment = async (item) => {
    try {
      await apiRequest(API_ENDPOINTS.postComment(post.id, item.id), { method: "DELETE" });
      setComments((current) => current.filter((commentItem) => commentItem.id !== item.id));
    } catch (cause) {
      updatePost({ interactionError: cause.message || "Unable to delete this comment." });
    }
  };
  const submitReply = async (event, item) => {
    event.preventDefault();
    if (!replyText.trim() || !requireAuth()) return;
    try {
      const created = await apiRequest(API_ENDPOINTS.postCommentReplies(post.id, item.id), {
        method: "POST",
        body: JSON.stringify({ content: replyText.trim() }),
      });
      const reply = created.reply || created;
      setComments((current) => current.map((commentItem) => commentItem.id === item.id
        ? { ...commentItem, replies: [...(commentItem.replies || []), reply] }
        : commentItem));
      setReplyText("");
      setReplyFor("");
    } catch (cause) {
      updatePost({ interactionError: cause.message || "Replies are unavailable." });
    }
  };

  const deletePost = async () => {
    if (!window.confirm("Delete this post?")) return;
    try {
      await apiRequest(API_ENDPOINTS.post(post.id), { method: "DELETE" });
      onDelete?.(post.id);
    } catch (cause) {
      updatePost({ interactionError: cause.message || "Unable to delete this post." });
    }
  };
  const openShare = () => {
    setCopied(false);
    setShareOpen(true);
  };
  const copyPostLink = async () => {
    const link = `${window.location.origin}/post/${post.id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch (cause) {
      updatePost({ interactionError: cause.message || "Unable to copy the post link." });
    }
  };

  return (
    <article className="post-card">
      <div className="post-header">
        <span className="avatar" style={{ backgroundColor: post.avatarColor || "var(--theme-accent)" }}>
          {firstValue(post.avatar, authorName.slice(0, 2).toUpperCase())}
        </span>
        <div>
          <strong>{authorName}</strong>
          <span>{authorHandle ? `@${String(authorHandle).replace(/^@/, "")} · ` : ""}{firstValue(post.shopName, post.shop) ? `${post.shopName || post.shop} · ` : ""}{firstValue(post.createdAt, post.time, "Recently")}</span>
        </div>
        {isOwner && <div className="post-menu"><Link href={`/post/${post.id}`}>Edit</Link><button type="button" onClick={deletePost}>Delete</button></div>}
      </div>
      {images.length > 0 && <Link className={`post-gallery post-gallery-link ${images.length === 1 ? "single" : ""}`} href={`/post/${post.id}`} aria-label="View post details">{images.slice(0, expanded ? 10 : 4).map((image, index) => <img key={`${image}-${index}`} src={image} alt={caption || "Post image"} />)}</Link>}
      <div className="post-content">
        {caption && <div className={`post-caption-wrap ${expanded ? "expanded" : ""}`}><p className="post-caption">{caption}</p>{caption.split(/\s+/).length > 20 && <button className="post-caption-more" type="button" onClick={() => setExpanded((value) => !value)}>{expanded ? "See less" : "See more"}</button>}</div>}
        {images.length > 4 && <button type="button" className="post-caption-more" onClick={() => setExpanded((value) => !value)}>{expanded ? "Show fewer images" : `View all ${images.length} images`}</button>}
        {products.length > 0 && <div className="social-product-grid">{products.map((product) => <ProductTile key={product.id} product={product} postId={post.id} />)}</div>}
        <div className="post-actions">
          <button type="button" aria-label="Like post" className={`post-action-button ${liked ? "active" : ""}`} onClick={() => toggle(API_ENDPOINTS.postLike, "likedByCurrentUser")}><Icon name="like" /><span>{post.likeCount ?? post.likes ?? 0}</span></button>
          <Link href={`/post/${post.id}`} aria-label="View comments" className="post-action-button"><Icon name="comment" /><span>{post.commentCount ?? post.commentsCount ?? comments.length}</span></Link>
          <button type="button" aria-label="Share post" className="post-action-button" onClick={openShare}><Icon name="share" /><span>Share</span></button>
          <button type="button" aria-label={saved ? "Unsave post" : "Save post"} className={`post-action-button ${saved ? "save-active" : ""}`} onClick={() => toggle(API_ENDPOINTS.postSave, "savedByCurrentUser")}><Icon name="save" /><span>{saved ? "Saved" : "Save"}</span></button>
        </div>
        {authWarning && <div className="post-auth-warning" role="alert"><span>{authWarning}</span><Link href="/authentication/login">Log in</Link><button type="button" onClick={() => setAuthWarning("")} aria-label="Dismiss warning">×</button></div>}
        {post.interactionError && <p className="form-error" role="alert">{post.interactionError}</p>}
        {showComments && <div className="post-comments">
          {comments.slice(0, visibleComments).map((item) => <div className="post-comment-thread" key={item.id || `${item.content}-${item.createdAt}`}>
            <div className="post-comment">
              <span><strong>{item.author?.username || item.username || "Member"}</strong> {item.content || item.text}</span>
              <span className="post-comment-actions">
                <button type="button" onClick={() => { setReplyFor(replyFor === item.id ? "" : item.id); setReplyText(""); }}>Reply</button>
                {item.createdByCurrentUser && <button type="button" onClick={() => deleteComment(item)}>Delete</button>}
              </span>
            </div>
            {item.replies?.map((reply) => <div className="post-reply" key={reply.id || reply.createdAt}><strong>{reply.author?.username || reply.username || "Member"}</strong> {reply.content || reply.text}</div>)}
            {replyFor === item.id && <form className="post-comment-form post-reply-form" onSubmit={(event) => submitReply(event, item)}><input value={replyText} onChange={(event) => setReplyText(event.target.value)} placeholder="Write a reply…" aria-label="Reply" /><button type="submit">Reply</button></form>}
          </div>)}
          {visibleComments < comments.length && <button type="button" className="post-caption-more post-see-more-comments" onClick={() => setVisibleComments((current) => current + 10)}>See more comments</button>}
          <form className="post-comment-form" onSubmit={submitComment}><input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add a comment…" aria-label="Comment" /><button type="submit">Post</button></form>
        </div>}
      </div>
      {shareOpen && <div className="share-modal-backdrop" role="presentation" onClick={() => setShareOpen(false)}><div className="share-modal" role="dialog" aria-modal="true" aria-labelledby={`share-title-${post.id}`} onClick={(event) => event.stopPropagation()}><button type="button" className="share-modal-close" onClick={() => setShareOpen(false)} aria-label="Close share dialog">×</button><h2 id={`share-title-${post.id}`}>Share this post</h2><p>Copy the current post link and share it with your community.</p><div className="share-link-field">{`${window.location.origin}/post/${post.id}`}</div><button type="button" className="create-button share-copy-button" onClick={copyPostLink}>{copied ? "Copied" : "Copy link"}</button></div></div>}
    </article>
  );
}
