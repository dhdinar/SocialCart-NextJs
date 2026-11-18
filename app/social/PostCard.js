"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../lib/api";
import { getProductImage } from "../lib/catalog";

function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function postImages(post) {
  const images = [post.images, post.imageUrls, post.media, post.image].find(
    (value) => Array.isArray(value) ? value.length > 0 : Boolean(value),
  );
  return (Array.isArray(images) ? images : images ? [images] : [])
    .map((image) => typeof image === "string" ? image : image?.url || image?.imageUrl || image?.src)
    .filter(Boolean);
}

function productsFor(post) {
  const products = [post.products, post.linkedProducts].find(
    (value) => Array.isArray(value) && value.length > 0,
  ) || (post.product ? [post.product] : post.productId != null ? [{ id: post.productId }] : []);
  return products.filter(Boolean)
    .map((product) => typeof product === "object"
      ? { ...product, id: firstValue(product.productId, product.id) }
      : { id: product })
    .filter((product) => product.id !== undefined);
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

function uniquePostImages(post) {
  return [...new Set(postImages(post))];
}

function PostMedia({ images, alt, postId, products, className }) {
  const slidesRef = useRef(null);
  const [activeImage, setActiveImage] = useState(0);
  const currentImage = Math.min(activeImage, Math.max(0, images.length - 1));
  const goToImage = (index) => {
    const slides = slidesRef.current;
    if (!slides) return;
    slides.scrollTo({ left: index * slides.clientWidth, behavior: "smooth" });
  };

  return (
    <>
      <div className={`social-post-media ${images.length ? "" : "social-post-media-empty"} ${className}`}>
        {images.length > 0 && <div
          ref={slidesRef}
          className="social-post-slides"
          role="group"
          aria-label="Post photos"
          onScroll={(event) => {
            const slides = event.currentTarget;
            if (slides.clientWidth) setActiveImage(Math.max(0, Math.min(images.length - 1, Math.round(slides.scrollLeft / slides.clientWidth))));
          }}
        >
          {images.map((image, index) => <Link
            key={image}
            href={`/post/${encodeURIComponent(postId)}`}
            className="social-post-image-link"
            aria-label={`View post photo ${index + 1} of ${images.length} and comments`}
          >
            <img src={image} alt={images.length > 1 ? `${alt} (photo ${index + 1} of ${images.length})` : alt} loading="lazy" />
          </Link>)}
        </div>}
        {products.length > 0 && <div className={`social-product-overlays ${products.length > 4 ? "social-product-overlays-many" : ""}`} aria-label="Linked products">
          {products.map((product) => <ProductTile key={product.id} product={product} />)}
        </div>}
        {images.length > 1 && <>
          <span className="social-post-image-count" role="status" aria-live="polite">{currentImage + 1} / {images.length}</span>
          <div className="social-post-image-controls">
            <button type="button" onClick={() => goToImage(currentImage - 1)} disabled={currentImage === 0} aria-label="Previous photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
            <button type="button" onClick={() => goToImage(currentImage + 1)} disabled={currentImage === images.length - 1} aria-label="Next photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg></button>
          </div>
        </>}
      </div>
      {images.length > 1 && <div className="social-post-image-dots" role="group" aria-label="Choose a post photo">
        {images.map((image, index) => <button key={image} type="button" onClick={() => goToImage(index)} aria-label={`Show photo ${index + 1} of ${images.length}`} aria-current={index === currentImage ? "true" : undefined}><span /></button>)}
      </div>}
    </>
  );
}

function ProductTile({ product }) {
  const image = getProductImage(product);
  const name = product.name || `Product ${product.id}`;
  const price = product.discountPrice ?? product.price;
  return (
    <Link href={`/shop/product/${encodeURIComponent(product.id)}`} className="social-product-card" aria-label={`View product: ${name}`}>
      {image ? <img className="social-product-thumbnail" src={image} alt={name} loading="lazy" /> : <span className="social-product-thumbnail social-product-placeholder">No image</span>}
      <span className="social-product-info">
        <strong title={name}>{name}</strong>
        <span className="social-product-price">{price != null ? `$${Number(price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}</span>
      </span>
    </Link>
  );
}

export default function PostCard({
  post,
  currentUser,
  onChange,
  onDelete,
  initialCommentsOpen = false,
}) {
  const [comments, setComments] = useState(Array.isArray(post.comments) ? post.comments : []);
  const [comment, setComment] = useState("");
  const [commentsState, setCommentsState] = useState(initialCommentsOpen ? "loading" : "idle");
  const [commentsError, setCommentsError] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const commentPending = useRef(false);
  const [expanded, setExpanded] = useState(initialCommentsOpen);
  const [busy, setBusy] = useState(false);
  const [authWarning, setAuthWarning] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [visibleComments, setVisibleComments] = useState(10);
  const [replyFor, setReplyFor] = useState("");
  const [replyText, setReplyText] = useState("");
  const products = productsFor(post);
  const images = uniquePostImages(post);
  const caption = post.caption || "";
  const author = firstValue(post.author, post.creator, post.user, {});
  const authorName = typeof author === "string" ? author : firstValue(author.name, author.username, "SocialCart member");
  const authorHandle = typeof author === "string" ? post.handle : firstValue(author.username, post.handle);
  const ownerId = firstValue(post.authorId, post.userId, author.id);
  const isOwner = currentUser && ownerId && String(ownerId) === String(currentUser);
  const liked = Boolean(post.likedByCurrentUser || post.isLiked);
  const saved = Boolean(post.savedByCurrentUser || post.isSaved);

  useEffect(() => {
    if (!initialCommentsOpen || !post.id) return;
    let active = true;
    apiRequest(API_ENDPOINTS.postComments(post.id))
      .then((data) => {
        if (!active) return;
        const loaded = Array.isArray(data) ? data : data.comments || data.content || [];
        setComments(Array.isArray(loaded) ? loaded : []);
        setCommentsError("");
        setCommentsState("ready");
      })
      .catch((cause) => {
        if (!active) return;
        setCommentsError(cause.message || "Unable to load comments.");
        setCommentsState("error");
      });
    return () => { active = false; };
  }, [initialCommentsOpen, post.id]);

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
    if (commentPending.current || commentsState === "loading" || !comment.trim() || !requireAuth()) return;
    commentPending.current = true;
    setCommentSubmitting(true);
    setCommentsError("");
    try {
      const created = await apiRequest(API_ENDPOINTS.postComments(post.id), {
        method: "POST",
        body: JSON.stringify({ content: comment.trim() }),
      });
      setComments((current) => [...current, created.comment || created]);
      setVisibleComments((current) => Math.max(current, comments.length + 1));
      updatePost({ commentCount: Math.max(Number(post.commentCount ?? post.commentsCount ?? 0), comments.length) + 1 });
      setComment("");
    } catch (cause) {
      setCommentsError(cause.message || "Unable to post your comment. Please try again.");
    } finally {
      commentPending.current = false;
      setCommentSubmitting(false);
    }
  };
  const deleteComment = async (item) => {
    try {
      await apiRequest(API_ENDPOINTS.postComment(post.id, item.id), { method: "DELETE" });
      setComments((current) => current.filter((commentItem) => commentItem.id !== item.id));
      updatePost({ commentCount: Math.max(0, Number(post.commentCount ?? post.commentsCount ?? comments.length) - 1) });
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
      {(images.length > 0 || products.length > 0) && <div className="post-gallery single"><PostMedia images={images} alt={caption || "Post image"} postId={post.id} products={products} className="post-gallery-media" /></div>}
      <div className="post-content">
        {caption && <div className={`post-caption-wrap ${expanded ? "expanded" : ""}`}><p className="post-caption">{caption}</p>{caption.split(/\s+/).length > 20 && <button className="post-caption-more" type="button" onClick={() => setExpanded((value) => !value)}>{expanded ? "See less" : "See more"}</button>}</div>}
        <div className="post-actions">
          <button type="button" aria-label="Like post" className={`post-action-button ${liked ? "active" : ""}`} onClick={() => toggle(API_ENDPOINTS.postLike, "likedByCurrentUser")}><Icon name="like" /><span>{post.likeCount ?? post.likes ?? 0}</span></button>
          <Link href={`/post/${encodeURIComponent(post.id)}#comments`} aria-label="View comments" className="post-action-button"><Icon name="comment" /><span>{post.commentCount ?? post.commentsCount ?? comments.length}</span></Link>
          <button type="button" aria-label="Share post" className="post-action-button" onClick={openShare}><Icon name="share" /><span>Share</span></button>
          <button type="button" aria-label={saved ? "Unsave post" : "Save post"} className={`post-action-button ${saved ? "save-active" : ""}`} onClick={() => toggle(API_ENDPOINTS.postSave, "savedByCurrentUser")}><Icon name="save" /><span>{saved ? "Saved" : "Save"}</span></button>
        </div>
        {authWarning && <div className="post-auth-warning" role="alert"><span>{authWarning}</span><Link href="/authentication/login">Log in</Link><button type="button" onClick={() => setAuthWarning("")} aria-label="Dismiss warning">×</button></div>}
        {post.interactionError && <p className="form-error" role="alert">{post.interactionError}</p>}
        {initialCommentsOpen && <section id="comments" className="post-comments" aria-label="Post comments">
          <h2 className="post-comments-heading">Comments</h2>
          {commentsState === "loading" && <p className="post-comments-status" role="status">Loading comments…</p>}
          {commentsState === "ready" && !comments.length && <p className="post-comments-status">No comments yet. Start the conversation.</p>}
          {commentsError && <p className="form-error" role="alert">{commentsError}</p>}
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
          <form className="post-comment-form" onSubmit={submitComment}><input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add a comment…" aria-label="Comment" disabled={commentSubmitting} /><button type="submit" disabled={commentSubmitting || commentsState === "loading" || !comment.trim()}>{commentSubmitting ? "Posting…" : "Post"}</button></form>
        </section>}
      </div>
      {shareOpen && <div className="share-modal-backdrop" role="presentation" onClick={() => setShareOpen(false)}><div className="share-modal" role="dialog" aria-modal="true" aria-labelledby={`share-title-${post.id}`} onClick={(event) => event.stopPropagation()}><button type="button" className="share-modal-close" onClick={() => setShareOpen(false)} aria-label="Close share dialog">×</button><h2 id={`share-title-${post.id}`}>Share this post</h2><p>Copy the current post link and share it with your community.</p><div className="share-link-field">{`${window.location.origin}/post/${post.id}`}</div><button type="button" className="create-button share-copy-button" onClick={copyPostLink}>{copied ? "Copied" : "Copy link"}</button></div></div>}
    </article>
  );
}
