"use client";

import { ADMIN_API, useAdminList } from "../_lib/adminApi";
import { matchesSearch } from "../_lib/demoData";
import {
  Avatar, Badge, DataTable, DemoNotice, EmptyState, ErrorState, FilterSelect, PageHeader, Pagination,
  SearchField, Toolbar, formatDateTime, formatRelative, readable, useListQuery,
} from "../_components/AdminUi";

/* AdminAuditLog.action values (see entity.md § AdminAuditLog). */
const ACTIONS = [
  "SHOP_APPROVED", "SHOP_REJECTED", "SHOP_SUSPENDED", "SHOP_REINSTATED", "SHOP_VERIFIED", "SHOP_UNVERIFIED", "SHOP_DELETED",
  "USER_ROLE_CHANGED", "USER_DISABLED", "USER_ENABLED", "USER_DELETED",
  "PRODUCT_HIDDEN", "PRODUCT_UNHIDDEN", "PRODUCT_FEATURED", "PRODUCT_UNFEATURED", "PRODUCT_DELETED",
  "ORDER_STATUS_CHANGED", "ORDER_PAYMENT_STATUS_CHANGED",
  "POST_HIDDEN", "POST_UNHIDDEN", "POST_DELETED", "COMMENT_DELETED",
  "REVIEW_HIDDEN", "REVIEW_UNHIDDEN", "REVIEW_DELETED",
  "REPORT_RESOLVED", "REPORT_DISMISSED",
  "CATEGORY_CREATED", "CATEGORY_UPDATED", "CATEGORY_DELETED",
  "SETTINGS_UPDATED",
];

const ACTION_OPTIONS = [{ value: "ALL", label: "All actions" }, ...ACTIONS.map((action) => ({ value: action, label: readable(action) }))];

const LIST = {
  endpoint: ADMIN_API.auditLogs,
  collection: "auditLogs",
  match: (entry, query) =>
    (!query.action || query.action === "ALL" || entry.action === query.action) &&
    matchesSearch(entry, query.search, ["adminUsername", "targetLabel", "details", "action"]),
};

/* Anchored on "_" so UNHIDDEN / UNVERIFIED don't read as HIDDEN / VERIFIED. */
function actionTone(action) {
  const value = String(action || "");
  if (/_(DELETED|SUSPENDED|HIDDEN|REJECTED|DISABLED|UNVERIFIED)$/.test(value)) return "red";
  if (/_(APPROVED|VERIFIED|REINSTATED|ENABLED|UNHIDDEN|RESOLVED|CREATED)$/.test(value)) return "green";
  return "neutral";
}

export default function Activity() {
  const { query, setFilter, setPage, setSize, setSort, setSearch } = useListQuery({ action: "ALL", search: "", sort: "createdAt,desc", size: 50 });
  const list = useAdminList(LIST, query);

  const columns = [
    { key: "createdAt", label: "When", sortKey: "createdAt", render: (entry) => (
      <><span>{formatRelative(entry.createdAt)}</span><small className="adm-cell-sub">{formatDateTime(entry.createdAt)}</small></>
    ) },
    { key: "admin", label: "Admin", render: (entry) => (
      <span className="adm-identity"><Avatar name={entry.adminUsername} size={28} /><span>{entry.adminUsername}</span></span>
    ) },
    { key: "action", label: "Action", render: (entry) => <Badge tone={actionTone(entry.action)}>{readable(entry.action)}</Badge> },
    { key: "target", label: "Target", render: (entry) => (
      <><span>{entry.targetLabel || `#${entry.targetId}`}</span><small className="adm-cell-sub">{readable(entry.targetType)}</small></>
    ) },
    { key: "details", label: "Details", hideOnMobile: true, render: (entry) => <span className="adm-cell-clip">{entry.details || "—"}</span> },
    { key: "ipAddress", label: "IP address", hideOnMobile: true, render: (entry) => <code className="adm-muted">{entry.ipAddress || "—"}</code> },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="System"
        title="Activity log"
        description="An audit trail of every change made from the admin panel — who did what, and when."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search admin, target or details" label="Search activity" />
        <FilterSelect label="Action" value={query.action} options={ACTION_OPTIONS} onChange={(value) => setFilter("action", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Admin activity"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="activity" title="No activity recorded yet" />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
    </div>
  );
}

/*
Backend API used by this page
Full JSON: admin-api.md § Activity log · new entity: entity.md § AdminAuditLog
-----------------------------------------------------------------------------
GET /api/admin/audit-logs?page=0&size=50&sort=createdAt,desc&search=urbansole&action=SHOP_APPROVED   (ADMIN)
  Read-only. The backend writes one AdminAuditLog row for EVERY mutating /api/admin/** call
  (from the service method, or an aspect around the admin controllers), including the
  existing CategoryController create / update / delete.
  search: adminUsername, targetLabel, details, action
  action: one of ACTIONS above (the UI shows any value it doesn't know, too)
  Row: { id, adminId, adminUsername, action, targetType, targetId, targetLabel,
         details,      // human readable; include "before → after" for edits
         ipAddress,    // HttpServletRequest.getRemoteAddr() or X-Forwarded-For behind a proxy
         createdAt }
  No update or delete endpoints — the log is append-only.
*/
