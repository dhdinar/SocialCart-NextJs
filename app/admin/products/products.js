"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { fetchCategoryHierarchy, getProductImage } from "../../lib/catalog";
import { ADMIN_API, DEMO_ENABLED, useAdminList, useAdminRecord } from "../_lib/adminApi";
import { getDemoCollection, getDemoSettings, matchesFlag, matchesSearch, removeDemo, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, Badge, DataTable, DemoNotice, DetailList, Drawer, DrawerSection, EmptyState, ErrorState, FilterSelect,
  InlineNotice, PageHeader, Pagination, SearchField, Stars, StatusBadge, StatusTabs, Thumb, Toolbar,
  formatDate, formatDateTime, formatMoney, formatNumber, readable, useListQuery,
} from "../_components/AdminUi";

function isInCategory(categoryId, wantedId) {
  const byId = new Map(getDemoCollection("categories").map((category) => [String(category.id), category]));
  for (let current = byId.get(String(categoryId)); current; current = byId.get(String(current.parentId))) {
    if (String(current.id) === String(wantedId)) return true;
  }
  return false;
}

const LIST = {
  endpoint: ADMIN_API.products,
  countsEndpoint: ADMIN_API.productCounts,
  collection: "products",
  match: (product, query) => {
    const threshold = getDemoSettings().lowStockThreshold;
    return (!query.status || query.status === "ALL" || product.status === query.status) &&
      matchesFlag(product.hidden, query.hidden) &&
      (!query.stock || query.stock === "ALL" || (query.stock === "OUT" ? product.stockQuantity === 0 : product.stockQuantity <= threshold)) &&
      matchesFlag(product.featured, query.featured) &&
      (!query.categoryId || query.categoryId === "ALL" || isInCategory(product.categoryId, query.categoryId)) &&
      matchesSearch(product, query.search, ["name", "shopName", "categoryPath"]);
  },
  counts: (products) => {
    const counts = { ALL: products.length, ACTIVE: 0, OUT_OF_STOCK: 0, INACTIVE: 0, DRAFT: 0, HIDDEN: 0 };
    products.forEach((product) => {
      counts[product.status] = (counts[product.status] || 0) + 1;
      if (product.hidden) counts.HIDDEN += 1;
    });
    return counts;
  },
};

/* Tabs follow ProductStatus (set by the seller); "Hidden" is the admin-only hidden flag. */
const TABS = [
  { value: "ALL", label: "All products", filters: { status: "ALL", hidden: "ALL" } },
  { value: "ACTIVE", label: "Active", filters: { status: "ACTIVE", hidden: "ALL" } },
  { value: "OUT_OF_STOCK", label: "Out of stock", filters: { status: "OUT_OF_STOCK", hidden: "ALL" } },
  { value: "INACTIVE", label: "Inactive", filters: { status: "INACTIVE", hidden: "ALL" } },
  { value: "DRAFT", label: "Drafts", filters: { status: "DRAFT", hidden: "ALL" } },
  { value: "HIDDEN", label: "Hidden by admin", filters: { status: "ALL", hidden: "true" } },
];

const tabOf = (query) => (query.hidden === "true" ? "HIDDEN" : query.status || "ALL");

const STOCK_OPTIONS = [
  { value: "ALL", label: "Any" },
  { value: "LOW", label: "Low stock" },
  { value: "OUT", label: "Out of stock" },
];

const FEATURED_OPTIONS = [
  { value: "ALL", label: "Any" },
  { value: "true", label: "Featured" },
  { value: "false", label: "Not featured" },
];

const shopLabel = (product) => product.shopName || product.shop?.shopname || product.shop?.shopName || (typeof product.shop === "string" ? product.shop : "") || "—";
const shopHandle = (product) => product.shopUsername || product.shop?.username || "";
const priceOf = (product) => product.discountPrice ?? product.price;
const ratingOf = (product) => product.averageRating ?? product.rating;

function ProductBadges({ product }) {
  return (
    <>
      <StatusBadge status={product.status || "ACTIVE"} />
      {product.hidden && <Badge tone="red" icon="eyeOff">Hidden</Badge>}
      {product.featured && <Badge tone="dark" icon="sparkle">Featured</Badge>}
    </>
  );
}

function useCategoryOptions() {
  const [options, setOptions] = useState([{ value: "ALL", label: "All categories" }]);
  useEffect(() => {
    let active = true;
    fetchCategoryHierarchy(apiRequest)
      .catch((cause) => {
        if (!DEMO_ENABLED) throw cause;
        return getDemoCollection("categories");
      })
      .then((categories) => {
        if (!active) return;
        const byId = new Map(categories.map((category) => [String(category.id), category]));
        const pathOf = (category) => {
          const names = [];
          for (let current = category; current; current = byId.get(String(current.parentId))) names.unshift(current.name);
          return names.join(" / ");
        };
        setOptions([
          { value: "ALL", label: "All categories" },
          ...categories.map((category) => ({ value: String(category.id), label: category.path || pathOf(category) }))
            .sort((left, right) => left.label.localeCompare(right.label)),
        ]);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return options;
}

function StockCell({ product }) {
  const stock = Number(product.stockQuantity);
  if (!Number.isFinite(stock)) return <span className="adm-muted">—</span>;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span className="adm-num">{formatNumber(stock)}</span>
      {stock === 0 ? <Badge tone="red">Out</Badge> : stock <= 5 ? <Badge tone="amber">Low</Badge> : null}
    </span>
  );
}

function PriceCell({ product }) {
  const hasDiscount = product.discountPrice != null && Number(product.discountPrice) < Number(product.price);
  return (
    <span className="adm-num">
      {formatMoney(priceOf(product))}
      {hasDiscount && <small className="adm-cell-sub" style={{ textDecoration: "line-through" }}>{formatMoney(product.price)}</small>}
    </span>
  );
}

function useProductActions(source, onDone) {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();

  const toggleHidden = async (product) => {
    const hiding = !product.hidden;
    const answer = await confirm({
      title: hiding ? `Hide "${product.name}"?` : `Show "${product.name}" again?`,
      message: hiding
        ? "It disappears from search, the storefront, the shop page and posts, whatever its status. The seller sees it as hidden with your reason and can't re-activate it."
        : "The listing goes back to its normal status set by the seller.",
      confirmLabel: hiding ? "Hide product" : "Make visible",
      tone: hiding ? "danger" : "default",
      reasonLabel: hiding ? "Reason shown to the seller" : undefined,
      reasonRequired: hiding,
      reasonPlaceholder: "e.g. Photos don't match the item",
    });
    if (!answer) return;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.productVisibility(product.id), { method: "PATCH", body: JSON.stringify({ hidden: hiding, reason: answer.reason }) }),
      demo: () => updateDemo("products", product.id, (current) => ({ hidden: hiding, hiddenReason: hiding ? answer.reason : null, featured: hiding ? false : current.featured })),
      success: hiding ? `"${product.name}" is now hidden.` : `"${product.name}" is visible again.`,
    });
    if (ok) onDone();
  };

  const toggleFeatured = async (product) => {
    const featured = !product.featured;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.productFeatured(product.id), { method: "PATCH", body: JSON.stringify({ featured }) }),
      demo: () => updateDemo("products", product.id, { featured }),
      success: featured ? `"${product.name}" will be featured on the storefront.` : `"${product.name}" is no longer featured.`,
    });
    if (ok) onDone();
  };

  const remove = async (product) => {
    const answer = await confirm({
      title: `Delete "${product.name}"?`,
      message: "The listing is removed permanently, including from carts, saved items and posts. Past orders keep their item details. This can't be undone.",
      confirmLabel: "Delete product",
      tone: "danger",
    });
    if (!answer) return false;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.product(product.id), { method: "DELETE" }),
      demo: () => removeDemo("products", product.id),
      success: `"${product.name}" was deleted.`,
    });
    if (ok) onDone();
    return Boolean(ok);
  };

  return { toggleHidden, toggleFeatured, remove };
}

function ProductDrawer({ row, source, onClose, onChanged }) {
  const { record, error, reload } = useAdminRecord({
    endpoint: ADMIN_API.product(row.id), collection: "products", recordId: row.id, source, initial: row,
  });
  const product = record || row;
  const actions = useProductActions(source, () => {
    reload();
    onChanged();
  });
  const hidden = Boolean(product.hidden);
  const canFeature = !hidden && product.status === "ACTIVE";
  const reviews = Array.isArray(product.recentReviews) ? product.recentReviews : [];
  const image = getProductImage(product);

  return (
    <Drawer
      open
      title={product.name}
      subtitle={`${shopLabel(product)}${product.categoryPath ? ` · ${product.categoryPath}` : ""}`}
      onClose={onClose}
      footer={(
        <>
          <Link href={`/shop/product/${encodeURIComponent(product.id)}`} className="adm-btn adm-btn-ghost adm-btn-sm">
            <AdminIcon name="external" size={15} /> View listing
          </Link>
          <button type="button" className="adm-btn adm-btn-danger-ghost adm-btn-sm" onClick={async () => { if (await actions.remove(product)) onClose(); }}>
            <AdminIcon name="trash" size={15} /> Delete
          </button>
          <span className="adm-spacer" />
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => actions.toggleFeatured(product)} disabled={!canFeature && !product.featured}
            title={canFeature || product.featured ? undefined : "Only active, visible products can be featured"}>
            <AdminIcon name="sparkle" size={15} /> {product.featured ? "Unfeature" : "Feature"}
          </button>
          <button type="button" className={`adm-btn adm-btn-sm ${hidden ? "adm-btn-primary" : "adm-btn-danger"}`} onClick={() => actions.toggleHidden(product)}>
            <AdminIcon name={hidden ? "eye" : "eyeOff"} size={15} /> {hidden ? "Make visible" : "Hide"}
          </button>
        </>
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- product images come from arbitrary shop hosts */}
      {image && <img src={image} alt="" className="adm-media" />}
      <div className="adm-badges" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <ProductBadges product={product} />
      </div>
      {error && <InlineNotice tone="warning">Showing summary only — {error}</InlineNotice>}
      {hidden && <InlineNotice tone="danger">Hidden by an admin{product.hiddenReason ? `: ${product.hiddenReason}` : "."}</InlineNotice>}
      {product.status === "DRAFT" && <InlineNotice>Draft — the seller hasn&apos;t published this listing yet.</InlineNotice>}

      <div className="adm-metrics">
        <div className="adm-metric"><span>Price</span><strong>{formatMoney(priceOf(product))}</strong></div>
        <div className="adm-metric"><span>In stock</span><strong>{formatNumber(product.stockQuantity)}</strong></div>
        <div className="adm-metric"><span>Sold</span><strong>{formatNumber(product.salesCount)}</strong></div>
        <div className="adm-metric"><span>Sales</span><strong>{formatMoney(product.revenue)}</strong></div>
      </div>

      <DrawerSection title="Listing">
        <DetailList items={[
          ["Shop", shopHandle(product) ? <Link href={`/shops/${encodeURIComponent(shopHandle(product))}`}>{shopLabel(product)}</Link> : shopLabel(product)],
          ["Category", product.categoryPath || product.category],
          ["Regular price", formatMoney(product.price)],
          ["Discount price", product.discountPrice != null ? formatMoney(product.discountPrice) : null],
          ["Status", readable(product.status)],
          ["Rating", product.reviewCount ? <><Stars rating={ratingOf(product)} /> {Number(ratingOf(product)).toFixed(1)} · {formatNumber(product.reviewCount)} reviews</> : "No reviews yet"],
          ["Listed", formatDateTime(product.createdAt)],
          ["Last updated", product.updatedAt && product.updatedAt !== product.createdAt ? formatDateTime(product.updatedAt) : null],
          ["Product ID", product.id],
        ]} />
      </DrawerSection>

      {product.description && <DrawerSection title="Description"><p className="adm-quote">{product.description}</p></DrawerSection>}

      {reviews.length > 0 && (
        <DrawerSection title="Recent reviews" action={<Link href={`/admin/reviews?search=${encodeURIComponent(product.name)}`} className="adm-text-link">All reviews</Link>}>
          <ul className="adm-comment-list">
            {reviews.map((review) => (
              <li key={review.id}>
                <Stars rating={review.rating} />
                <div><small>{review.username}{review.createdAt ? ` · ${formatDate(review.createdAt)}` : ""}{review.hidden ? " · hidden" : ""}</small><p>{review.comment}</p></div>
                {review.reportsCount > 0 ? <Badge tone="red" icon="flag">{review.reportsCount}</Badge> : <span />}
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}
    </Drawer>
  );
}

export default function Products({ initialTab, initialStock, initialSearch }) {
  const initialFilters = (TABS.find((tab) => tab.value === initialTab) || TABS[0]).filters;
  const { query, setFilter, setFilters, setPage, setSize, setSort, setSearch } = useListQuery({
    ...initialFilters,
    stock: initialStock || "ALL",
    featured: "ALL",
    categoryId: "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const categories = useCategoryOptions();
  const [selected, setSelected] = useState(null);

  const columns = [
    { key: "product", label: "Product", render: (product) => (
      <span className="adm-identity">
        <Thumb src={getProductImage(product)} />
        <span className="adm-identity-text">
          <strong className="adm-identity-name">{product.name}</strong>
          <small>{product.categoryPath || product.category || "Uncategorised"}</small>
        </span>
      </span>
    ) },
    { key: "shop", label: "Shop", hideOnMobile: true, render: (product) => shopLabel(product) },
    { key: "price", label: "Price", align: "right", sortKey: "price", render: (product) => <PriceCell product={product} /> },
    { key: "stockQuantity", label: "Stock", sortKey: "stockQuantity", render: (product) => <StockCell product={product} /> },
    { key: "salesCount", label: "Sold", align: "right", sortKey: "salesCount", hideOnMobile: true, render: (product) => <span className="adm-num">{formatNumber(product.salesCount)}</span> },
    { key: "averageRating", label: "Rating", sortKey: "averageRating", hideOnMobile: true, render: (product) => product.reviewCount
      ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Stars rating={ratingOf(product)} /><small className="adm-muted">{formatNumber(product.reviewCount)}</small></span>
      : <span className="adm-muted">—</span> },
    { key: "status", label: "Status", render: (product) => (
      <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
        <ProductBadges product={product} />
      </span>
    ) },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (product) => (
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setSelected(product)}>Manage</button>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Marketplace"
        title="Products"
        description="Every listing across all shops. Hide listings that break the rules and choose what's featured on the storefront."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={TABS} value={tabOf(query)} counts={list.counts}
        onChange={(value) => setFilters(TABS.find((tab) => tab.value === value).filters)} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search product, shop or category" label="Search products" />
        <FilterSelect label="Category" value={query.categoryId} options={categories} onChange={(value) => setFilter("categoryId", value)} />
        <FilterSelect label="Stock" value={query.stock} options={STOCK_OPTIONS} onChange={(value) => setFilter("stock", value)} />
        <FilterSelect label="Storefront" value={query.featured} options={FEATURED_OPTIONS} onChange={(value) => setFilter("featured", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Products"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          onRowClick={setSelected}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="box" title="No products match these filters" />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
      {selected && <ProductDrawer key={selected.id} row={selected} source={list.source} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </div>
  );
}

/*
Backend API used by this page (ADMIN authority unless noted)
Full JSON: admin-api.md § Products · entity changes: entity.md § Products
------------------------------------------------------------------------
Entity today: Products { id, name, description, category, price, discountPrice, stockQuantity,
              status (ProductStatus: DRAFT | ACTIVE | INACTIVE | OUT_OF_STOCK), averageRating,
              reviewCount, images (ProductImage.imageUrl), shop, createdAt, updatedAt }
To add:       featured, hidden, hiddenReason
status stays seller-owned; admins moderate with the separate `hidden` flag so a
seller can't undo a takedown by re-activating the listing.

GET /api/categories, GET /api/categories/{id}/subcategories   (PUBLIC, already exist)
  Used for the category filter.

GET /api/admin/products?page=0&size=20&sort=createdAt,desc&search=tote&status=ACTIVE&hidden=false&featured=true&stock=LOW&categoryId=3
  All products from all shops, including DRAFT / INACTIVE / hidden ones.
  search:     product name, shop name, category path
  status:     DRAFT | ACTIVE | INACTIVE | OUT_OF_STOCK
  hidden:     true | false
  featured:   true | false
  stock:      LOW (stockQuantity <= settings.lowStockThreshold) | OUT (= 0)
  categoryId: this category AND all its subcategories
  sort:       createdAt | price | stockQuantity | salesCount | averageRating
  Row: { id, name, description, price, discountPrice, stockQuantity, status, averageRating,
         reviewCount, images: ["..."], categoryId, category, categoryPath,
         shopId, shopName, shopUsername, featured, hidden, hiddenReason, createdAt, updatedAt,
         salesCount, revenue }        // SUM(OrderItem.quantity / subtotal), excluding CANCELLED orders

GET /api/admin/products/counts
  { "ALL": 1432, "ACTIVE": 1300, "OUT_OF_STOCK": 80, "INACTIVE": 30, "DRAFT": 22, "HIDDEN": 12 }
  (HIDDEN counts hidden = true across every status.)

GET /api/admin/products/{id}
  Row + "recentReviews": [ { id, username, rating, comment, hidden, reportsCount, createdAt } ]  // latest 4

PATCH /api/admin/products/{id}/visibility   Body: { "hidden": true, "reason": "Photos don't match the item" }
  reason required when hiding; hiding also clears featured. 200 -> updated row.
  Public endpoints (/api/product, /api/product/{id}, /shop/**, /api/shops/{username}/products,
  post product links) must skip hidden products. ProductService.getAllProducts already
  filters status == ACTIVE; add `&& !hidden`.

PATCH /api/admin/products/{id}/featured     Body: { "featured": true }
  400 unless status == ACTIVE and not hidden. 200 -> updated row.
  The storefront home (app/eHome/eHome.js) orders products by `featuredProductIds`
  from GET /api/storefront/home — build that list from featured products.

DELETE /api/admin/products/{id}   -> 204
  OrderItem.product is NOT NULL, so return 409 when the product has orders
  (hide it instead); otherwise delete its ProductImage, PostProduct and Review rows.
*/
