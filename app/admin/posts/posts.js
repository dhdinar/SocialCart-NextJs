"use client";

import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "../../lib/api";
import { ADMIN_API, useAdminList, useAdminRecord } from "../_lib/adminApi";
import { matchesFlag, matchesSearch, removeDemo, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, Avatar, Badge, DataTable, DemoNotice, DetailList, Drawer, DrawerSection, EmptyState, ErrorState,
  FilterSelect, InlineNotice, PageHeader, Pagination, RoleBadge, SearchField, StatusBadge, StatusTabs, Thumb, Toolbar,
  formatDateTime, formatMoney, formatNumber, formatRelative, readable, useListQuery,
} from "../_components/AdminUi";

/* Tabs map onto two API filters: hidden (new Post.hidden flag) and reported (has OPEN reports). */
const TABS = [
  { value: "ALL", label: "All posts", filters: { hidden: "ALL", reported: "ALL" } },
  { value: "PUBLISHED", label: "Published", filters: { hidden: "false", reported: "ALL" } },
  { value: "REPORTED", label: "Reported", filters: { hidden: "ALL", reported: "true" } },
  { value: "HIDDEN", label: "Hidden", filters: { hidden: "true", reported: "ALL" } },
];

const tabOf = (query) => (query.reported === "true" ? "REPORTED" : query.hidden === "true" ? "HIDDEN" : query.hidden === "false" ? "PUBLISHED" : "ALL");

/* Post.postType (PostType enum). Buyers can only use GENERAL and PRODUCT_REVIEW. */
const POST_TYPES = ["GENERAL", "PRODUCT_REVIEW", "PRODUCT_POST", "PROMOTION", "NEW_ARRIVAL", "ANNOUNCEMENT"];
const TYPE_OPTIONS = [{ value: "ALL", label: "Any type" }, ...POST_TYPES.map((type) => ({ value: type, label: readable(type) }))];

const LIST = {
  endpoint: ADMIN_API.posts,
  countsEndpoint: ADMIN_API.postCounts,
  collection: "posts",
  match: (post, query) =>
    matchesFlag(post.hidden, query.hidden) &&
    (query.reported !== "true" || post.reportsCount > 0) &&
    (!query.postType || query.postType === "ALL" || post.postType === query.postType) &&
    matchesSearch(post, query.search, ["caption", "authorUsername", "shopName"]),
  counts: (posts) => ({
    ALL: posts.length,
    PUBLISHED: posts.filter((post) => !post.hidden).length,
    REPORTED: posts.filter((post) => post.reportsCount > 0).length,
    HIDDEN: posts.filter((post) => post.hidden).length,
  }),
};

function postImage(post) {
  const candidate = [post.images, post.imageUrl, post.imageUrls, post.image]
    .map((value) => (Array.isArray(value) ? value[0] : value))
    .find(Boolean);
  return typeof candidate === "string" ? candidate : candidate?.url || candidate?.imageUrl || "";
}

const captionOf = (post) => post.caption || post.content || post.text || "";
const authorOf = (post) => post.authorUsername || post.author?.username || "unknown";
const shopOf = (post) => post.shopName || post.shop?.shopname || "";
const shopHandleOf = (post) => post.shopUsername || post.shop?.username || "";
const commentAuthor = (comment) => comment.authorUsername || comment.author?.username || "unknown";
const postStatus = (post) => (post.hidden ? "HIDDEN" : "PUBLISHED");

function usePostActions(source, onDone) {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();

  const toggleHidden = async (post) => {
    const hiding = !post.hidden;
    const answer = await confirm({
      title: hiding ? "Hide this post?" : "Restore this post?",
      message: hiding
        ? "It's removed from the feed, shop page and profile. The author sees it as hidden with your reason."
        : "It becomes visible in the feed again.",
      confirmLabel: hiding ? "Hide post" : "Restore post",
      tone: hiding ? "danger" : "default",
      reasonLabel: hiding ? "Reason shown to the author" : undefined,
      reasonRequired: hiding,
    });
    if (!answer) return;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.postVisibility(post.id), { method: "PATCH", body: JSON.stringify({ hidden: hiding, reason: answer.reason }) }),
      demo: () => updateDemo("posts", post.id, { hidden: hiding, hiddenReason: hiding ? answer.reason : null }),
      success: hiding ? "Post hidden." : "Post restored.",
    });
    if (ok) onDone();
  };

  const remove = async (post) => {
    const answer = await confirm({
      title: "Delete this post?",
      message: "The post, its images, likes, saves, product links and comments are permanently deleted. This can't be undone.",
      confirmLabel: "Delete post",
      tone: "danger",
    });
    if (!answer) return false;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.post(post.id), { method: "DELETE" }),
      demo: () => removeDemo("posts", post.id),
      success: "Post deleted.",
    });
    if (ok) onDone();
    return Boolean(ok);
  };

  const removeComment = async (post, comment) => {
    const replies = Array.isArray(comment.replies) ? comment.replies.length : 0;
    const answer = await confirm({
      title: comment.isReply ? "Delete this reply?" : "Delete this comment?",
      message: `"${comment.content}" by ${commentAuthor(comment)} will be removed${replies ? `, along with ${replies} ${replies === 1 ? "reply" : "replies"}` : ""}.`,
      confirmLabel: comment.isReply ? "Delete reply" : "Delete comment",
      tone: "danger",
    });
    if (!answer) return;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.postComment(post.id, comment.id), { method: "DELETE" }),
      demo: () => updateDemo("posts", post.id, (current) => ({
        comments: current.comments
          .filter((item) => item.id !== comment.id)
          .map((item) => ({ ...item, replies: (item.replies || []).filter((reply) => reply.id !== comment.id) })),
        commentCount: Math.max(0, (current.commentCount || 0) - 1 - replies),
      })),
      success: comment.isReply ? "Reply deleted." : "Comment deleted.",
    });
    if (ok) onDone();
  };

  return { toggleHidden, remove, removeComment };
}

function PostDrawer({ row, source, onClose, onChanged }) {
  const { record, isLoading, error, reload } = useAdminRecord({
    endpoint: ADMIN_API.post(row.id), collection: "posts", recordId: row.id, source, initial: row,
  });
  const post = record || row;
  const actions = usePostActions(source, () => {
    reload();
    onChanged();
  });
  const hidden = Boolean(post.hidden);
  const image = postImage(post);
  const products = Array.isArray(post.products) ? post.products : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const thread = comments.flatMap((comment) => [comment, ...(comment.replies || []).map((reply) => ({ ...reply, isReply: true }))]);
  const author = authorOf(post);

  return (
    <Drawer
      open
      title={`Post by ${author}`}
      subtitle={`Posted ${formatDateTime(post.createdAt)}`}
      onClose={onClose}
      footer={(
        <>
          <Link href={`/post/${encodeURIComponent(post.id)}`} className="adm-btn adm-btn-ghost adm-btn-sm"><AdminIcon name="external" size={15} /> View post</Link>
          <span className="adm-spacer" />
          <button type="button" className="adm-btn adm-btn-danger-ghost adm-btn-sm" onClick={async () => { if (await actions.remove(post)) onClose(); }}>
            <AdminIcon name="trash" size={15} /> Delete
          </button>
          <button type="button" className={`adm-btn adm-btn-sm ${hidden ? "adm-btn-primary" : "adm-btn-danger"}`} onClick={() => actions.toggleHidden(post)}>
            <AdminIcon name={hidden ? "eye" : "eyeOff"} size={15} /> {hidden ? "Restore" : "Hide"}
          </button>
        </>
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- post images come from arbitrary hosts */}
      {image && <img src={image} alt="" className="adm-media" />}
      <div className="adm-badges" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <StatusBadge status={postStatus(post)} />
        {post.postType && <Badge tone="neutral">{readable(post.postType)}</Badge>}
        {post.reportsCount > 0 && <Badge tone="red" icon="flag">{formatNumber(post.reportsCount)} reports</Badge>}
      </div>
      {error && <InlineNotice tone="warning">Showing summary only — {error}</InlineNotice>}
      {hidden && <InlineNotice tone="danger">Hidden{post.hiddenReason ? `: ${post.hiddenReason}` : " by an admin."}</InlineNotice>}
      {post.reportsCount > 0 && <InlineNotice tone="warning">This post has open reports. <Link href={`/admin/reports?search=${encodeURIComponent(captionOf(post).slice(0, 30))}`}>Review them</Link>.</InlineNotice>}

      {captionOf(post) && <p className="adm-quote">{captionOf(post)}</p>}

      <div className="adm-metrics">
        <div className="adm-metric"><span>Likes</span><strong>{formatNumber(post.likeCount)}</strong></div>
        <div className="adm-metric"><span>Comments</span><strong>{formatNumber(post.commentCount ?? thread.length)}</strong></div>
        <div className="adm-metric"><span>Saves</span><strong>{formatNumber(post.saveCount)}</strong></div>
        <div className="adm-metric"><span>Reports</span><strong>{formatNumber(post.reportsCount ?? 0)}</strong></div>
      </div>

      <DrawerSection title="Author">
        <DetailList items={[
          ["Account", <span key="author" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><Link href={`/admin/users?search=${encodeURIComponent(author)}`}>{author}</Link>{post.authorRole && <RoleBadge role={post.authorRole} />}</span>],
          ["Shop", shopHandleOf(post) ? <Link href={`/shops/${encodeURIComponent(shopHandleOf(post))}`}>{shopOf(post)}</Link> : shopOf(post) || "Personal post"],
          ["Type", readable(post.postType)],
          ["Last edited", post.updatedAt && post.updatedAt !== post.createdAt ? formatDateTime(post.updatedAt) : null],
          ["Post ID", post.id],
        ]} />
      </DrawerSection>

      {products.length > 0 && (
        <DrawerSection title="Tagged products">
          <ul className="adm-item-list">
            {products.map((product) => (
              <li key={product.id}>
                <AdminIcon name="box" size={18} />
                <Link href={`/shop/product/${encodeURIComponent(product.id)}`} className="adm-strong-link">{product.name || `Product ${product.id}`}</Link>
                <span className="adm-num">{formatMoney(product.discountPrice ?? product.price)}</span>
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}

      <DrawerSection title={`Comments (${formatNumber(thread.length)})`}>
        {isLoading && !thread.length ? <span className="adm-skeleton" style={{ width: "50%" }} /> : thread.length ? (
          <ul className="adm-comment-list">
            {thread.map((comment) => {
              const username = commentAuthor(comment);
              return (
                <li key={comment.id} className={comment.isReply ? "is-reply" : undefined}>
                  <Avatar name={username} size={28} />
                  <div>
                    <small><strong>{username}</strong>{comment.isReply ? " replied" : ""} · {formatRelative(comment.createdAt)}</small>
                    <p>{comment.content}</p>
                  </div>
                  <button type="button" className="adm-icon-btn" aria-label={`Delete ${comment.isReply ? "reply" : "comment"} by ${username}`} onClick={() => actions.removeComment(post, comment)}>
                    <AdminIcon name="trash" size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <p className="adm-muted" style={{ margin: 0, fontSize: 13.5 }}>No comments.</p>}
      </DrawerSection>
    </Drawer>
  );
}

export default function Posts({ initialTab, initialSearch }) {
  const initialFilters = (TABS.find((tab) => tab.value === initialTab) || TABS[0]).filters;
  const { query, setFilter, setFilters, setPage, setSize, setSort, setSearch } = useListQuery({
    ...initialFilters,
    postType: "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const [selected, setSelected] = useState(null);

  const columns = [
    { key: "post", label: "Post", render: (post) => (
      <span className="adm-identity">
        <Thumb src={postImage(post)} />
        <span className="adm-cell-clip">{captionOf(post) || <span className="adm-muted">No caption</span>}</span>
      </span>
    ) },
    { key: "author", label: "Author", render: (post) => <><span>{authorOf(post)}</span><small className="adm-cell-sub">{shopOf(post) || readable(post.postType)}</small></> },
    { key: "likeCount", label: "Likes", align: "right", sortKey: "likeCount", hideOnMobile: true, render: (post) => <span className="adm-num">{formatNumber(post.likeCount)}</span> },
    { key: "commentCount", label: "Comments", align: "right", sortKey: "commentCount", hideOnMobile: true, render: (post) => <span className="adm-num">{formatNumber(post.commentCount)}</span> },
    { key: "reportsCount", label: "Reports", sortKey: "reportsCount", render: (post) => post.reportsCount > 0 ? <Badge tone="red" icon="flag">{formatNumber(post.reportsCount)}</Badge> : <span className="adm-muted">—</span> },
    { key: "status", label: "Status", render: (post) => <StatusBadge status={postStatus(post)} /> },
    { key: "createdAt", label: "Posted", sortKey: "createdAt", hideOnMobile: true, render: (post) => <span className="adm-muted">{formatRelative(post.createdAt)}</span> },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (post) => (
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setSelected(post)}>Review</button>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Community"
        title="Posts"
        description="Social posts from shops and buyers. Hide or delete posts and remove abusive comments."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={TABS} value={tabOf(query)} counts={list.counts}
        onChange={(value) => setFilters(TABS.find((tab) => tab.value === value).filters)} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search caption, author or shop" label="Search posts" />
        <FilterSelect label="Type" value={query.postType} options={TYPE_OPTIONS} onChange={(value) => setFilter("postType", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Posts"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          onRowClick={setSelected}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="chat" title="No posts match these filters" />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
      {selected && <PostDrawer key={selected.id} row={selected} source={list.source} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </div>
  );
}

/*
Backend API used by this page (all require the ADMIN authority)
Full JSON: admin-api.md § Posts · entity changes: entity.md § Post
-----------------------------------------------------------------
Entity today: Post { id, caption, postType (PostType), author (User), shop (nullable), images (PostImage),
              products (PostProduct), likes (PostLike), saves (PostSave), comments (PostComment), createdAt, updatedAt }
              PostComment { id, content, post, author, parentComment, replies, createdAt, updatedAt }
To add:       Post.hidden, Post.hiddenReason

GET /api/admin/posts?page=0&size=20&sort=createdAt,desc&search=drop&hidden=false&reported=true&postType=PROMOTION
  All posts, including hidden ones.
  search:   caption, author username, shop name
  hidden:   true | false
  reported: true = posts with at least one OPEN report
  postType: GENERAL | PRODUCT_REVIEW | PRODUCT_POST | PROMOTION | NEW_ARRIVAL | ANNOUNCEMENT
  sort:     createdAt | likeCount | commentCount | reportsCount
  Row: { id, caption, postType, authorId, authorUsername, authorRole, shopId, shopName, shopUsername,
         images: ["/api/posts/images/41"],          // same URLs PostResponse uses
         products: [ { id, name, price, discountPrice, images } ],
         likeCount, commentCount, saveCount,        // countLikes / countComments (incl. replies) / COUNT(PostSave)
         reportsCount,                              // OPEN reports with targetType POST
         hidden, hiddenReason, createdAt, updatedAt }

GET /api/admin/posts/counts
  { "ALL": 5120, "PUBLISHED": 5100, "REPORTED": 6, "HIDDEN": 20 }   // PUBLISHED = hidden false

GET /api/admin/posts/{id}
  Row + "comments": [ { id, content, authorId, authorUsername, createdAt,
                        replies: [ { id, content, authorId, authorUsername, createdAt } ] } ]
  (top-level comments via PostRepository.getComments, replies via getReplies)

PATCH /api/admin/posts/{id}/visibility    Body: { "hidden": true, "reason": "Spam" }
  reason required when hiding. Hidden posts are excluded from /api/feed, /api/posts,
  /api/posts/{id} (404 for everyone but the author) and /api/users/{username}/posts.
  200 -> updated row.

DELETE /api/admin/posts/{id}   -> 204   (cascade removes images, products, likes, saves, comments)

DELETE /api/admin/posts/{postId}/comments/{commentId}   -> 204
  Any comment or reply; deleting a comment also deletes its replies (cascade).
  The user endpoint DELETE /api/posts/{id}/comments/{commentId} only allows the author
  (deleteOwnComment), so admins need this one.
*/
