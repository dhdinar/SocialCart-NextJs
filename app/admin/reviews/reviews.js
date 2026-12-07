"use client";

import Link from "next/link";
import { apiRequest } from "../../lib/api";
import { ADMIN_API, useAdminList } from "../_lib/adminApi";
import { matchesFlag, matchesSearch, removeDemo, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, Badge, DataTable, DemoNotice, EmptyState, ErrorState, FilterSelect, PageHeader, Pagination,
  SearchField, Stars, StatusBadge, StatusTabs, Toolbar, formatDate, formatNumber, useListQuery,
} from "../_components/AdminUi";

/* Tabs map onto two API filters: hidden (new Review.hidden flag) and reported (has OPEN reports). */
const TABS = [
  { value: "ALL", label: "All reviews", filters: { hidden: "ALL", reported: "ALL" } },
  { value: "VISIBLE", label: "Visible", filters: { hidden: "false", reported: "ALL" } },
  { value: "REPORTED", label: "Reported", filters: { hidden: "ALL", reported: "true" } },
  { value: "HIDDEN", label: "Hidden", filters: { hidden: "true", reported: "ALL" } },
];

const tabOf = (query) => (query.reported === "true" ? "REPORTED" : query.hidden === "true" ? "HIDDEN" : query.hidden === "false" ? "VISIBLE" : "ALL");

const RATING_OPTIONS = [
  { value: "ALL", label: "Any" },
  ...[5, 4, 3, 2, 1].map((rating) => ({ value: String(rating), label: `${rating} star${rating === 1 ? "" : "s"}` })),
];

const LIST = {
  endpoint: ADMIN_API.reviews,
  countsEndpoint: ADMIN_API.reviewCounts,
  collection: "reviews",
  match: (review, query) =>
    matchesFlag(review.hidden, query.hidden) &&
    (query.reported !== "true" || review.reportsCount > 0) &&
    (!query.rating || query.rating === "ALL" || String(review.rating) === query.rating) &&
    matchesSearch(review, query.search, ["comment", "productName", "username", "shopName"]),
  counts: (reviews) => ({
    ALL: reviews.length,
    VISIBLE: reviews.filter((review) => !review.hidden).length,
    REPORTED: reviews.filter((review) => review.reportsCount > 0).length,
    HIDDEN: reviews.filter((review) => review.hidden).length,
  }),
};

const authorOf = (review) => review.username || review.user?.username || "unknown";
const reviewStatus = (review) => (review.hidden ? "HIDDEN" : "VISIBLE");
const productNameOf = (review) => review.productName || review.product?.name || `Product ${review.productId}`;

export default function Reviews({ initialTab, initialSearch }) {
  const initialFilters = (TABS.find((tab) => tab.value === initialTab) || TABS[0]).filters;
  const { query, setFilter, setFilters, setPage, setSize, setSort, setSearch } = useListQuery({
    ...initialFilters,
    rating: "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();

  const toggleHidden = async (review) => {
    const hiding = !review.hidden;
    const answer = await confirm({
      title: hiding ? "Hide this review?" : "Show this review again?",
      message: hiding
        ? `"${review.comment}" will no longer appear on ${productNameOf(review)} or count toward its averageRating and reviewCount.`
        : "It will appear on the product and count toward its rating again.",
      confirmLabel: hiding ? "Hide review" : "Show review",
      tone: hiding ? "danger" : "default",
      reasonLabel: hiding ? "Reason (kept in the activity log)" : undefined,
    });
    if (!answer) return;
    const ok = await run({
      source: list.source,
      request: () => apiRequest(ADMIN_API.reviewVisibility(review.id), { method: "PATCH", body: JSON.stringify({ hidden: hiding, reason: answer.reason || null }) }),
      demo: () => updateDemo("reviews", review.id, { hidden: hiding, hiddenReason: hiding ? answer.reason || null : null }),
      success: hiding ? "Review hidden." : "Review is visible again.",
    });
    if (ok) list.reload();
  };

  const remove = async (review) => {
    const answer = await confirm({
      title: "Delete this review?",
      message: `The review by ${authorOf(review)} is removed permanently and the product's averageRating and reviewCount are recalculated.`,
      confirmLabel: "Delete review",
      tone: "danger",
    });
    if (!answer) return;
    const ok = await run({
      source: list.source,
      request: () => apiRequest(ADMIN_API.review(review.id), { method: "DELETE" }),
      demo: () => removeDemo("reviews", review.id),
      success: "Review deleted.",
    });
    if (ok) list.reload();
  };

  const columns = [
    { key: "review", label: "Review", render: (review) => (
      <span style={{ display: "grid", gap: 4 }}>
        <Stars rating={review.rating} />
        <span className="adm-cell-clip">{review.comment || <span className="adm-muted">No comment</span>}</span>
      </span>
    ) },
    { key: "product", label: "Product", render: (review) => (
      <>
        <Link href={`/shop/product/${encodeURIComponent(review.productId ?? review.product?.id ?? "")}`} className="adm-strong-link">{productNameOf(review)}</Link>
        {review.shopName && <small className="adm-cell-sub">{review.shopName}</small>}
      </>
    ) },
    { key: "author", label: "Author", hideOnMobile: true, render: (review) => <Link href={`/admin/users?search=${encodeURIComponent(authorOf(review))}`}>{authorOf(review)}</Link> },
    { key: "reportsCount", label: "Reports", sortKey: "reportsCount", render: (review) => review.reportsCount > 0 ? <Badge tone="red" icon="flag">{formatNumber(review.reportsCount)}</Badge> : <span className="adm-muted">—</span> },
    { key: "hidden", label: "Status", render: (review) => <StatusBadge status={reviewStatus(review)} /> },
    { key: "createdAt", label: "Date", sortKey: "createdAt", hideOnMobile: true, render: (review) => formatDate(review.createdAt) },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (review) => (
      <div className="adm-row-actions">
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggleHidden(review)}>
          <AdminIcon name={review.hidden ? "eye" : "eyeOff"} size={14} /> {review.hidden ? "Show" : "Hide"}
        </button>
        <button type="button" className="adm-icon-btn" aria-label={`Delete review by ${authorOf(review)}`} onClick={() => remove(review)}>
          <AdminIcon name="trash" size={15} />
        </button>
      </div>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Community"
        title="Reviews"
        description="Product reviews from buyers. Hide fake or abusive reviews so ratings stay trustworthy."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={TABS} value={tabOf(query)} counts={list.counts}
        onChange={(value) => setFilters(TABS.find((tab) => tab.value === value).filters)} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search review text, product, author or shop" label="Search reviews" />
        <FilterSelect label="Rating" value={query.rating} options={RATING_OPTIONS} onChange={(value) => setFilter("rating", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Reviews"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="star" title="No reviews match these filters" />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
    </div>
  );
}

/*
Backend API used by this page (all require the ADMIN authority)
Full JSON: admin-api.md § Reviews · entity changes: entity.md § Review
---------------------------------------------------------------------
Entity today: Review { id, product, user, rating, comment }
To add:       createdAt, hidden, hiddenReason
NOTE: there is no endpoint that creates reviews yet (ReviewRequestDto exists but no
controller uses it), so this list stays empty until buyers can post reviews.

GET /api/admin/reviews?page=0&size=20&sort=createdAt,desc&search=fake&hidden=false&reported=true&rating=1
  search:   comment, product name, author username, shop name
  hidden:   true | false
  reported: true = reviews with at least one OPEN report
  rating:   1..5
  sort:     createdAt | rating | reportsCount
  Row: { id, rating, comment, productId, productName, shopId, shopName, userId, username,
         hidden, hiddenReason, reportsCount, createdAt }

GET /api/admin/reviews/counts
  { "ALL": 8400, "VISIBLE": 8380, "REPORTED": 3, "HIDDEN": 20 }   // VISIBLE = hidden false

PATCH /api/admin/reviews/{id}/visibility    Body: { "hidden": true, "reason": "Fake review" }
  Then recalculate Products.averageRating / reviewCount from visible reviews only
  (ReviewRepository.getAverageRating / countByProduct_Id need an `AND r.hidden = false`).
  200 -> updated row.

DELETE /api/admin/reviews/{id}   -> 204, then recalculate the product's averageRating / reviewCount.
*/
