"use client";

import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "../../lib/api";
import { getProductImage } from "../../lib/catalog";
import { ADMIN_API, useAdminList, useAdminRecord } from "../_lib/adminApi";
import { countBy, matchesSearch, removeDemo, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, Avatar, Badge, DataTable, DemoNotice, DetailList, Drawer, DrawerSection, EmptyState, ErrorState,
  FilterSelect, Identity, InlineNotice, PageHeader, Pagination, SearchField, StatusBadge, StatusTabs, Thumb,
  Toolbar, formatDate, formatDateTime, formatMoney, formatNumber, useListQuery,
} from "../_components/AdminUi";

const LIST = {
  endpoint: ADMIN_API.shops,
  countsEndpoint: ADMIN_API.shopCounts,
  collection: "shops",
  match: (shop, query) =>
    (!query.status || query.status === "ALL" || shop.status === query.status) &&
    (!query.verified || query.verified === "ALL" || String(Boolean(shop.verified)) === query.verified) &&
    matchesSearch(shop, query.search, ["shopname", "username", "city", "email"]),
  counts: (shops) => countBy(shops, "status"),
};

const STATUS_TABS = [
  { value: "ALL", label: "All shops" },
  { value: "PENDING", label: "Applications" },
  { value: "APPROVED", label: "Approved" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "REJECTED", label: "Rejected" },
];

const VERIFIED_OPTIONS = [
  { value: "ALL", label: "Any" },
  { value: "true", label: "Verified" },
  { value: "false", label: "Not verified" },
];

const STATUS_COPY = {
  APPROVE: {
    status: "APPROVED",
    title: (shop) => `Approve ${shop.shopname}?`,
    message: "The shop goes live: its storefront, products and posts become visible and the owner can start selling.",
    confirmLabel: "Approve shop",
    success: (shop) => `${shop.shopname} is now live.`,
  },
  REINSTATE: {
    status: "APPROVED",
    title: (shop) => `Reinstate ${shop.shopname}?`,
    message: "The storefront, products and posts become visible again.",
    confirmLabel: "Reinstate shop",
    success: (shop) => `${shop.shopname} has been reinstated.`,
  },
  REJECT: {
    status: "REJECTED",
    title: (shop) => `Reject ${shop.shopname}'s application?`,
    message: "The owner is told why and can update their details and apply again.",
    confirmLabel: "Reject application",
    danger: true,
    reasonLabel: "Reason sent to the owner",
    reasonPlaceholder: "e.g. We couldn't verify your business address",
    success: (shop) => `${shop.shopname}'s application was rejected.`,
  },
  SUSPEND: {
    status: "SUSPENDED",
    title: (shop) => `Suspend ${shop.shopname}?`,
    message: "The storefront, products and posts are hidden from the marketplace. Existing orders stay visible to the owner and buyers.",
    confirmLabel: "Suspend shop",
    danger: true,
    reasonLabel: "Reason sent to the owner",
    reasonPlaceholder: "e.g. Repeated late shipments",
    success: (shop) => `${shop.shopname} has been suspended.`,
  },
};

function useShopActions(source, onDone) {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();

  const changeStatus = async (shop, kind) => {
    const copy = STATUS_COPY[kind];
    const answer = await confirm({
      title: copy.title(shop),
      message: copy.message,
      confirmLabel: copy.confirmLabel,
      tone: copy.danger ? "danger" : "default",
      reasonLabel: copy.reasonLabel,
      reasonRequired: Boolean(copy.reasonLabel),
      reasonPlaceholder: copy.reasonPlaceholder,
    });
    if (!answer) return false;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.shopStatus(shop.id), { method: "PATCH", body: JSON.stringify({ status: copy.status, reason: answer.reason }) }),
      demo: () => updateDemo("shops", shop.id, { status: copy.status, statusReason: answer.reason }),
      success: copy.success(shop),
    });
    if (ok) onDone();
    return Boolean(ok);
  };

  const toggleVerified = async (shop) => {
    const verified = !shop.verified;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.shopVerification(shop.id), { method: "PATCH", body: JSON.stringify({ verified }) }),
      demo: () => updateDemo("shops", shop.id, { verified }),
      success: verified ? `${shop.shopname} now has a verified badge.` : `Verified badge removed from ${shop.shopname}.`,
    });
    if (ok) onDone();
  };

  const remove = async (shop) => {
    const answer = await confirm({
      title: `Delete ${shop.shopname}?`,
      message: "This permanently deletes the shop, its products and posts. The owner's account becomes a buyer (USER) account. Past orders are kept. This can't be undone.",
      confirmLabel: "Delete shop",
      tone: "danger",
    });
    if (!answer) return false;
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.shop(shop.id), { method: "DELETE" }),
      demo: () => removeDemo("shops", shop.id),
      success: `${shop.shopname} was deleted.`,
    });
    if (ok) onDone();
    return Boolean(ok);
  };

  return { changeStatus, toggleVerified, remove };
}

function StatusButtons({ shop, actions, size = "adm-btn-sm" }) {
  if (shop.status === "PENDING") {
    return (
      <>
        <button type="button" className={`adm-btn adm-btn-danger-ghost ${size}`} onClick={() => actions.changeStatus(shop, "REJECT")}>Reject</button>
        <button type="button" className={`adm-btn adm-btn-success ${size}`} onClick={() => actions.changeStatus(shop, "APPROVE")}>
          <AdminIcon name="check" size={15} /> Approve
        </button>
      </>
    );
  }
  if (shop.status === "SUSPENDED") return <button type="button" className={`adm-btn adm-btn-primary ${size}`} onClick={() => actions.changeStatus(shop, "REINSTATE")}>Reinstate</button>;
  if (shop.status === "REJECTED") return <button type="button" className={`adm-btn adm-btn-ghost ${size}`} onClick={() => actions.changeStatus(shop, "APPROVE")}>Approve anyway</button>;
  return <button type="button" className={`adm-btn adm-btn-danger ${size}`} onClick={() => actions.changeStatus(shop, "SUSPEND")}><AdminIcon name="ban" size={15} /> Suspend</button>;
}

function ShopDrawer({ row, source, onClose, onChanged }) {
  const { record, error, reload } = useAdminRecord({
    endpoint: ADMIN_API.shop(row.id), collection: "shops", recordId: row.id, source, initial: row,
  });
  const shop = record || row;
  const actions = useShopActions(source, () => {
    reload();
    onChanged();
  });
  const topProducts = Array.isArray(shop.topProducts) ? shop.topProducts : [];
  const owner = shop.owner || null;

  return (
    <Drawer
      open
      title={shop.shopname}
      subtitle={`@${shop.username}`}
      onClose={onClose}
      footer={(
        <>
          <Link href={`/shops/${encodeURIComponent(shop.username)}`} className="adm-btn adm-btn-ghost adm-btn-sm">
            <AdminIcon name="external" size={15} /> Storefront
          </Link>
          <button type="button" className="adm-btn adm-btn-danger-ghost adm-btn-sm"
            onClick={async () => { if (await actions.remove(shop)) onClose(); }}>
            <AdminIcon name="trash" size={15} /> Delete
          </button>
          <span className="adm-spacer" />
          {shop.status === "APPROVED" && (
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => actions.toggleVerified(shop)}>
              <AdminIcon name="verified" size={15} /> {shop.verified ? "Remove badge" : "Verify"}
            </button>
          )}
          <StatusButtons shop={shop} actions={actions} />
        </>
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- shop covers come from arbitrary hosts */}
      {shop.coverUrl && <img src={shop.coverUrl} alt="" className="adm-media" />}
      <div className="adm-drawer-hero">
        <Avatar name={shop.shopname} src={shop.logoUrl} square size={56} />
        <div>
          <strong style={{ fontSize: 16 }}>{shop.shopname}</strong>
          <div className="adm-badges">
            <StatusBadge status={shop.status} />
            {shop.verified && <Badge tone="blue" icon="verified">Verified</Badge>}
          </div>
        </div>
      </div>

      {error && <InlineNotice tone="warning">Showing summary only — {error}</InlineNotice>}
      {shop.status === "PENDING" && <InlineNotice>New application. Check the business details below before approving.</InlineNotice>}
      {shop.statusReason && ["SUSPENDED", "REJECTED"].includes(shop.status) && <InlineNotice tone="danger">{shop.statusReason}</InlineNotice>}

      <div className="adm-metrics">
        <div className="adm-metric"><span>Products</span><strong>{formatNumber(shop.productsCount)}</strong></div>
        <div className="adm-metric"><span>Orders</span><strong>{formatNumber(shop.ordersCount)}</strong></div>
        <div className="adm-metric"><span>Sales</span><strong>{formatMoney(shop.revenue)}</strong></div>
        <div className="adm-metric"><span>Followers</span><strong>{formatNumber(shop.followersCount)}</strong></div>
      </div>

      {shop.description && (
        <DrawerSection title="About">
          <p className="adm-quote">{shop.description}</p>
        </DrawerSection>
      )}

      <DrawerSection title="Business details">
        <DetailList items={[
          ["Owner", <Link key="owner" href={`/admin/users?search=${encodeURIComponent(owner?.username || shop.username)}`}>{owner?.username || shop.username}</Link>],
          ["Owner account", owner ? (owner.enabled === false ? "Disabled" : "Active") : null],
          ["Email", shop.email || owner?.email],
          ["Phone", shop.phone],
          ["Address", [shop.address, shop.city, shop.state, shop.postalCode].filter(Boolean).join(", ") || null],
          ["Country", shop.country],
          ["Website", shop.website ? <a href={shop.website} target="_blank" rel="noreferrer noopener">{shop.website}</a> : null],
          ["Rating", shop.rating ? `${Number(shop.rating).toFixed(1)} / 5` : null],
          ["Registered", shop.createdAt ? formatDateTime(shop.createdAt) : null],
          ["Shop ID", shop.id],
        ]} />
      </DrawerSection>

      {topProducts.length > 0 && (
        <DrawerSection title="Best-selling products" action={<Link href={`/admin/products?search=${encodeURIComponent(shop.shopname)}`} className="adm-text-link">All products</Link>}>
          <ul className="adm-item-list">
            {topProducts.map((product) => (
              <li key={product.id}>
                <Thumb src={getProductImage(product)} size={38} />
                <span>
                  <strong>{product.name}</strong>
                  <small>{formatNumber(product.salesCount)} sold · {formatNumber(product.stockQuantity)} in stock</small>
                </span>
                <strong className="adm-num">{formatMoney(product.discountPrice ?? product.price)}</strong>
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}
    </Drawer>
  );
}

export default function Shops({ initialStatus, initialSearch }) {
  const { query, setFilter, setPage, setSize, setSort, setSearch } = useListQuery({
    status: initialStatus || "ALL",
    verified: "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const [selected, setSelected] = useState(null);
  const actions = useShopActions(list.source, list.reload);

  const columns = [
    { key: "shop", label: "Shop", render: (shop) => (
      <Identity
        name={shop.shopname}
        after={shop.verified && <> <AdminIcon name="verified" size={14} className="adm-verified" /></>}
        subtitle={`@${shop.username}${shop.city ? ` · ${shop.city}` : ""}`}
        src={shop.logoUrl}
        square
      />
    ) },
    { key: "owner", label: "Owner", hideOnMobile: true, render: (shop) => <><span>{shop.username}</span><small className="adm-cell-sub">{shop.email}</small></> },
    { key: "productsCount", label: "Products", align: "right", sortKey: "productsCount", hideOnMobile: true, render: (shop) => <span className="adm-num">{formatNumber(shop.productsCount)}</span> },
    { key: "followersCount", label: "Followers", align: "right", sortKey: "followersCount", hideOnMobile: true, render: (shop) => <span className="adm-num">{formatNumber(shop.followersCount)}</span> },
    { key: "revenue", label: "Sales", align: "right", sortKey: "revenue", render: (shop) => <span className="adm-num">{formatMoney(shop.revenue)}</span> },
    { key: "status", label: "Status", render: (shop) => <StatusBadge status={shop.status} /> },
    { key: "createdAt", label: "Registered", sortKey: "createdAt", hideOnMobile: true, render: (shop) => (shop.createdAt ? formatDate(shop.createdAt) : "—") },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (shop) => (
      <div className="adm-row-actions">
        {shop.status === "PENDING"
          ? <StatusButtons shop={shop} actions={actions} />
          : <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setSelected(shop)}>Manage</button>}
      </div>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Marketplace"
        title="Shops"
        description="Review new seller applications, award verified badges and act on shops that break the rules."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={STATUS_TABS} value={query.status} counts={list.counts} onChange={(value) => setFilter("status", value)} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search shop name, username, city or email" label="Search shops" />
        <FilterSelect label="Badge" value={query.verified} options={VERIFIED_OPTIONS} onChange={(value) => setFilter("verified", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Shops"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          onRowClick={setSelected}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="shop" title={query.status === "PENDING" ? "No applications waiting" : "No shops match these filters"} />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
      {selected && <ShopDrawer key={selected.id} row={selected} source={list.source} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </div>
  );
}

/*
Backend API used by this page (all require the ADMIN authority)
Full JSON: admin-api.md § Shops · entity changes: entity.md § Shop
-----------------------------------------------------------------
Entity today: Shop { id, user (owner, OneToOne), shopname, description, address, city, state,
              postalCode, country, phone, website, logoUrl, coverUrl, verified, products }
To add:       status (ShopStatus: PENDING | APPROVED | SUSPENDED | REJECTED), statusReason, createdAt

The shop's public handle is its owner's username (/api/shops/{username} uses
shopRepository.findByUser_Username), so "username" below = shop.user.username.
POST /api/shop (ShopService.createShop) should save new shops as PENDING when
settings.requireShopApproval is true, and public endpoints (/api/shops/*,
/api/product, /shop/**, /api/feed) should only show APPROVED shops.

GET /api/admin/shops?page=0&size=20&sort=createdAt,desc&search=sole&status=PENDING&verified=true
  search:   shopname, owner username, city, owner email
  status:   PENDING | APPROVED | SUSPENDED | REJECTED
  verified: true | false
  sort:     createdAt | productsCount | followersCount | revenue
  Row: { id, userId, username, shopname, email, phone, description, address, city, state,
         postalCode, country, website, logoUrl, coverUrl, verified, status, statusReason, createdAt,
         productsCount,                // productRepository.countByShop_Id
         followersCount,               // followRepository.countByShop_Id
         ordersCount, revenue,         // from OrderItem rows of this shop's products, excluding CANCELLED orders
         rating }                      // average of its products' averageRating (null when none)

GET /api/admin/shops/counts
  { "ALL": 184, "PENDING": 12, "APPROVED": 160, "SUSPENDED": 8, "REJECTED": 4 }

GET /api/admin/shops/{id}
  Row + "owner": { id, username, email, enabled, createdAt },
        "topProducts": [ { id, name, images, price, discountPrice, stockQuantity, status, salesCount } ]  // top 5

PATCH /api/admin/shops/{id}/status          Body: { "status": "SUSPENDED", "reason": "Late shipments" }
  status: APPROVED | REJECTED | SUSPENDED; reason required for REJECTED and SUSPENDED.
  400 for impossible transitions. 200 -> updated row.

PATCH /api/admin/shops/{id}/verification    Body: { "verified": true }
  Sets the existing Shop.verified column. 200 -> updated row.

DELETE /api/admin/shops/{id}   -> 204
  Deletes the shop's products (+ ProductImage), posts and follows; owner's roles become {USER}.
  OrderItem rows reference products, so either block deletion when orders exist (409)
  or soft-delete products instead.
*/
