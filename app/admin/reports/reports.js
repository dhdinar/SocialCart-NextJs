"use client";

import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "../../lib/api";
import { ADMIN_API, useAdminList, useAdminRecord } from "../_lib/adminApi";
import { countBy, matchesSearch, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, Badge, DataTable, DemoNotice, DetailList, Drawer, DrawerSection, EmptyState, ErrorState, FilterSelect,
  InlineNotice, PageHeader, Pagination, SearchField, StatusBadge, StatusTabs, Toolbar,
  formatDateTime, formatRelative, readable, useListQuery,
} from "../_components/AdminUi";

const LIST = {
  endpoint: ADMIN_API.reports,
  countsEndpoint: ADMIN_API.reportCounts,
  collection: "reports",
  match: (report, query) =>
    (!query.status || query.status === "ALL" || report.status === query.status) &&
    (!query.targetType || query.targetType === "ALL" || report.targetType === query.targetType) &&
    matchesSearch(report, query.search, ["targetLabel", "targetOwner", "details", "reason", "reporterUsername"]),
  counts: (reports) => countBy(reports, "status"),
};

const STATUS_TABS = [
  { value: "OPEN", label: "Open" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
  { value: "ALL", label: "All reports" },
];

const TARGET_OPTIONS = [
  { value: "ALL", label: "Anything" },
  { value: "PRODUCT", label: "Products" },
  { value: "POST", label: "Posts" },
  { value: "COMMENT", label: "Comments" },
  { value: "REVIEW", label: "Reviews" },
  { value: "SHOP", label: "Shops" },
  { value: "USER", label: "Users" },
];

const TARGET_ICONS = { PRODUCT: "box", POST: "chat", COMMENT: "chat", REVIEW: "star", SHOP: "shop", USER: "user" };

/* What "remove content" means per target; SHOP/USER targets can only be suspended. */
const REMOVE_LABEL = { PRODUCT: "Hide product", POST: "Hide post", COMMENT: "Delete comment", REVIEW: "Hide review" };

const RESOLUTIONS = {
  DISMISS: {
    body: { status: "DISMISSED", action: "NONE" },
    title: "Dismiss this report?",
    message: "No action is taken against the content. The reporter is told it didn't break the rules.",
    confirmLabel: "Dismiss report",
    reasonLabel: "Note",
    success: "Report dismissed.",
  },
  REMOVE: {
    body: { status: "RESOLVED", action: "REMOVE_CONTENT" },
    title: "Remove the reported content?",
    message: "Products, posts and reviews are hidden (hidden = true); comments are deleted. Other open reports on the same content are resolved too.",
    confirmLabel: "Remove content",
    danger: true,
    reasonLabel: "Reason sent to the owner",
    required: true,
    success: "Content removed and report resolved.",
  },
  SUSPEND: {
    body: { status: "RESOLVED", action: "SUSPEND_OWNER" },
    title: (report) => (report.targetType === "SHOP" ? "Suspend this shop?" : "Disable the owner's account?"),
    message: (report) => (report.targetType === "SHOP"
      ? "The shop's status becomes Suspended and its storefront, products and posts are hidden."
      : `${report.targetOwner || "The owner"}'s account is disabled (User.enabled = false) and they can't sign in.`),
    confirmLabel: (report) => (report.targetType === "SHOP" ? "Suspend shop" : "Disable account"),
    danger: true,
    reasonLabel: "Reason sent to the owner",
    required: true,
    success: (report) => (report.targetType === "SHOP" ? "Shop suspended and report resolved." : "Account disabled and report resolved."),
  },
};

const copyOf = (value, report) => (typeof value === "function" ? value(report) : value);

function ReportDrawer({ row, source, onClose, onChanged }) {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();
  const { record, error, reload } = useAdminRecord({
    endpoint: ADMIN_API.report(row.id), collection: "reports", recordId: row.id, source, initial: row,
  });
  const report = record || row;
  const [busy, setBusy] = useState(false);
  const open = report.status === "OPEN";

  const resolve = async (kind) => {
    const copy = RESOLUTIONS[kind];
    const answer = await confirm({
      title: copyOf(copy.title, report),
      message: copyOf(copy.message, report),
      confirmLabel: copyOf(copy.confirmLabel, report),
      tone: copy.danger ? "danger" : "default",
      reasonLabel: copy.reasonLabel,
      reasonRequired: Boolean(copy.required),
    });
    if (!answer) return;
    setBusy(true);
    const body = { ...copy.body, note: answer.reason };
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.report(report.id), { method: "PATCH", body: JSON.stringify(body) }),
      demo: () => updateDemo("reports", report.id, { ...body, resolvedBy: "you", resolvedAt: new Date().toISOString() }),
      success: copyOf(copy.success, report),
    });
    setBusy(false);
    if (ok) {
      reload();
      onChanged();
    }
  };

  return (
    <Drawer
      open
      title={`${readable(report.targetType)} report`}
      subtitle={`Reported ${formatDateTime(report.createdAt)} by ${report.reporterUsername || "a member"}`}
      onClose={onClose}
      footer={open ? (
        <>
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => resolve("DISMISS")} disabled={busy}>Dismiss</button>
          <span className="adm-spacer" />
          <button type="button" className="adm-btn adm-btn-danger-ghost adm-btn-sm" onClick={() => resolve("SUSPEND")} disabled={busy}>
            <AdminIcon name="ban" size={15} /> {report.targetType === "SHOP" ? "Suspend shop" : "Disable owner"}
          </button>
          {REMOVE_LABEL[report.targetType] && (
            <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => resolve("REMOVE")} disabled={busy}>
              <AdminIcon name="eyeOff" size={15} /> {REMOVE_LABEL[report.targetType]}
            </button>
          )}
        </>
      ) : null}
    >
      <div className="adm-badges" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <StatusBadge status={report.status} />
        <Badge tone="neutral" icon="flag">{readable(report.reason)}</Badge>
      </div>
      {error && <InlineNotice tone="warning">Showing summary only — {error}</InlineNotice>}

      <DrawerSection
        title={`Reported ${readable(report.targetType).toLowerCase()}`}
        action={report.targetUrl ? <Link href={report.targetUrl} className="adm-text-link">Open on site ↗</Link> : null}
      >
        <p className="adm-quote">{report.targetLabel || `#${report.targetId}`}</p>
        <DetailList items={[
          ["Owner", report.targetOwner ? <Link href={`/admin/users?search=${encodeURIComponent(report.targetOwner)}`}>{report.targetOwner}</Link> : null],
          ["Target ID", report.targetId],
        ]} />
      </DrawerSection>

      <DrawerSection title="Report">
        <DetailList items={[
          ["Reason", readable(report.reason)],
          ["Details", report.details || "No details given"],
          ["Reporter", report.reporterUsername ? <Link href={`/admin/users?search=${encodeURIComponent(report.reporterUsername)}`}>{report.reporterUsername}</Link> : "Anonymous"],
          ["Submitted", formatDateTime(report.createdAt)],
          ["Report ID", report.id],
        ]} />
      </DrawerSection>

      {!open && (
        <DrawerSection title="Outcome">
          <DetailList items={[
            ["Decision", readable(report.status)],
            ["Action taken", report.action ? readable(report.action) : "None"],
            ["Note", report.note],
            ["Handled by", report.resolvedBy],
            ["Handled", formatDateTime(report.resolvedAt)],
          ]} />
        </DrawerSection>
      )}
    </Drawer>
  );
}

export default function Reports({ initialStatus, initialSearch }) {
  const { query, setFilter, setPage, setSize, setSort, setSearch } = useListQuery({
    status: initialStatus || "OPEN",
    targetType: "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const [selected, setSelected] = useState(null);

  const columns = [
    { key: "target", label: "Reported content", render: (report) => (
      <span className="adm-identity">
        <span className="adm-stat-icon"><AdminIcon name={TARGET_ICONS[report.targetType] || "flag"} size={16} /></span>
        <span className="adm-identity-text">
          <span className="adm-cell-clip" style={{ fontWeight: 600 }}>{report.targetLabel || `#${report.targetId}`}</span>
          <small>{readable(report.targetType)}{report.targetOwner ? ` · ${report.targetOwner}` : ""}</small>
        </span>
      </span>
    ) },
    { key: "reason", label: "Reason", render: (report) => (
      <>
        <Badge tone="neutral">{readable(report.reason)}</Badge>
        <small className="adm-cell-sub adm-cell-clip">{report.details}</small>
      </>
    ) },
    { key: "reporter", label: "Reporter", hideOnMobile: true, render: (report) => report.reporterUsername || <span className="adm-muted">Anonymous</span> },
    { key: "createdAt", label: "Reported", sortKey: "createdAt", hideOnMobile: true, render: (report) => <span className="adm-muted" title={formatDateTime(report.createdAt)}>{formatRelative(report.createdAt)}</span> },
    { key: "status", label: "Status", render: (report) => <StatusBadge status={report.status} /> },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (report) => (
      <button type="button" className={`adm-btn adm-btn-sm ${report.status === "OPEN" ? "adm-btn-primary" : "adm-btn-ghost"}`} onClick={() => setSelected(report)}>
        {report.status === "OPEN" ? "Review" : "View"}
      </button>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Community"
        title="Reports"
        description="Content the community flagged. Dismiss false alarms, remove what breaks the rules, or suspend repeat offenders."
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={STATUS_TABS} value={query.status} counts={list.counts} onChange={(value) => setFilter("status", value)} />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search content, owner, details or reporter" label="Search reports" />
        <FilterSelect label="Type" value={query.targetType} options={TARGET_OPTIONS} onChange={(value) => setFilter("targetType", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Reports"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          onRowClick={setSelected}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="flag" title={query.status === "OPEN" ? "No open reports — nice work" : "No reports match these filters"} />}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
      {selected && <ReportDrawer key={selected.id} row={selected} source={list.source} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </div>
  );
}

/*
Backend API used by this page
Full JSON: admin-api.md § Reports · new entity: entity.md § Report
------------------------------------------------------------------
There is no Report entity yet, and the storefront has no "Report" button. Add one to
products, posts, comments, reviews, shop pages and user profiles that calls:

POST /api/reports        (any signed-in user)
  Body: { "targetType": "POST", "targetId": 712, "reason": "SPAM", "details": "Same link on many posts" }
  targetType: PRODUCT | POST | COMMENT | REVIEW | SHOP | USER
  reason:     SPAM | COUNTERFEIT | OFFENSIVE | MISLEADING | SCAM | OTHER
  201 -> { "id": 301, "status": "OPEN" }. 409 when this user already has an OPEN report on the target.
  Optional: auto-hide the target once it has settings.autoHideReportThreshold OPEN reports.

GET /api/admin/reports?page=0&size=20&sort=createdAt,desc&search=spam&status=OPEN&targetType=POST   (ADMIN)
  search: targetLabel, targetOwner, details, reason, reporter username
  Row: { id, targetType, targetId,
         targetLabel,   // product name / post caption / comment or review text / shopname / username
         targetOwner,   // username that owns the content (shop -> shop.user.username)
         targetUrl,     // frontend path: /shop/product/{id}, /post/{id}, /shops/{username}, /user/{username}
         reason, details, reporterId, reporterUsername,
         status, action, note, resolvedBy, resolvedAt, createdAt }

GET /api/admin/reports/counts   (ADMIN)
  { "ALL": 120, "OPEN": 7, "RESOLVED": 90, "DISMISSED": 23 }

GET /api/admin/reports/{id}     (ADMIN)  -> same shape as a row

PATCH /api/admin/reports/{id}   (ADMIN)
  Body: { "status": "RESOLVED" | "DISMISSED",
          "action": "NONE" | "REMOVE_CONTENT" | "SUSPEND_OWNER",
          "note": "..." }            // note required for REMOVE_CONTENT and SUSPEND_OWNER
  REMOVE_CONTENT: PRODUCT / POST / REVIEW -> hidden = true (+ hiddenReason = note); COMMENT -> delete PostComment.
  SUSPEND_OWNER:  SHOP -> Shop.status = SUSPENDED; anything else -> owner User.enabled = false.
  Apply the same decision to the other OPEN reports on that target.
  200 -> updated row (resolvedBy = admin username, resolvedAt = now). 409 when no longer OPEN.
*/
