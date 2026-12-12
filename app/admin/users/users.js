"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api";
import useAccountSession from "../../components/account/useAccountSession";
import { ADMIN_API, useAdminList, useAdminRecord } from "../_lib/adminApi";
import { addDemo, getDemoCollection, matchesFlag, matchesSearch, removeDemo, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import {
  AdminIcon, Avatar, DataTable, DemoNotice, DetailList, Drawer, DrawerSection, EmptyState, ErrorState,
  FilterSelect, Identity, InlineNotice, PageHeader, Pagination, RoleBadge, SearchField, StatusBadge, StatusTabs,
  Toolbar, formatDate, formatDateTime, formatMoney, formatNumber, formatRelative, primaryRole, shortReference, useListQuery,
} from "../_components/AdminUi";

const LIST = {
  endpoint: ADMIN_API.users,
  countsEndpoint: ADMIN_API.userCounts,
  collection: "users",
  match: (user, query) =>
    (!query.role || query.role === "ALL" || primaryRole(user) === query.role) &&
    matchesFlag(user.enabled !== false, query.enabled) &&
    matchesSearch(user, query.search, ["username", "email"]),
  counts: (users) => {
    const counts = { ALL: users.length, USER: 0, SHOP: 0, ADMIN: 0 };
    users.forEach((user) => { counts[primaryRole(user)] += 1; });
    return counts;
  },
};

/* User.enabled is the only account state the backend has; disabled users can't sign in. */
const accountStatus = (user) => (user.enabled === false ? "DISABLED" : "ACTIVE");

const ROLE_TABS = [
  { value: "ALL", label: "All users" },
  { value: "USER", label: "Buyers" },
  { value: "SHOP", label: "Sellers" },
  { value: "ADMIN", label: "Admins" },
];

const ENABLED_OPTIONS = [
  { value: "ALL", label: "Any" },
  { value: "true", label: "Active" },
  { value: "false", label: "Disabled" },
];

const ROLE_OPTIONS = [
  { value: "USER", label: "Buyer (USER)" },
  { value: "SHOP", label: "Seller (SHOP)" },
  { value: "ADMIN", label: "Administrator (ADMIN)" },
];

const EMPTY_ADMIN = { username: "", email: "", password: "", confirm: "" };

/* Client-side checks; the backend repeats them and answers with { message, errors }. */
function validateAdmin(form) {
  const errors = {};
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(form.username.trim())) errors.username = "3–50 letters, numbers, dots, dashes or underscores.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email.";
  if (form.password.length < 8) errors.password = "At least 8 characters.";
  else if (form.password.length > 72) errors.password = "At most 72 characters.";
  if (form.confirm !== form.password) errors.confirm = "Passwords don't match.";
  return errors;
}

function AddAdminDialog({ source, onClose, onCreated }) {
  const run = useAdminAction();
  const [form, setForm] = useState(EMPTY_ADMIN);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const firstFieldRef = useRef(null);

  useEffect(() => {
    firstFieldRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validateAdmin(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = { username: form.username.trim(), email: form.email.trim(), password: form.password };
    setBusy(true);
    const created = await run({
      source,
      request: async () => {
        try {
          return await apiRequest(ADMIN_API.users, { method: "POST", body: JSON.stringify(body) });
        } catch (cause) {
          const fieldErrors = cause?.data?.errors;
          if (fieldErrors && typeof fieldErrors === "object") setErrors(fieldErrors);
          throw cause;
        }
      },
      demo: () => {
        if (getDemoCollection("users").some((user) => user.username === body.username)) {
          throw new Error("Username is already taken");
        }
        return addDemo("users", { username: body.username, email: body.email, enabled: true, role: "ADMIN", roles: ["ADMIN"] });
      },
      success: `${body.username} is now an administrator.`,
      failure: "The admin account could not be created.",
    });
    setBusy(false);
    if (created) onCreated();
  };

  const field = (name, label, props = {}) => (
    <label className="adm-field">
      <span>{label}</span>
      <input
        ref={name === "username" ? firstFieldRef : undefined}
        value={form[name]}
        onChange={update(name)}
        aria-invalid={errors[name] ? "true" : undefined}
        disabled={busy}
        required
        {...props}
      />
      {errors[name] && <small style={{ color: "var(--bad-text)" }}>{errors[name]}</small>}
    </label>
  );

  return (
    <div className="adm-modal-layer">
      <button type="button" className="adm-modal-backdrop" aria-label="Cancel" onClick={() => !busy && onClose()} />
      <form className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="add-admin-title" onSubmit={submit} noValidate>
        <span className="adm-modal-icon"><AdminIcon name="shield" size={20} /></span>
        <h2 id="add-admin-title">Add an administrator</h2>
        <p>Admins can see and change everything on SocialCart, including other accounts. Share the password with them privately.</p>
        {field("username", "Username", { autoComplete: "off", maxLength: 50 })}
        {field("email", "Email", { type: "email", autoComplete: "off" })}
        {field("password", "Password", { type: "password", autoComplete: "new-password", maxLength: 72 })}
        {field("confirm", "Confirm password", { type: "password", autoComplete: "new-password", maxLength: 72 })}
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>
            {busy ? "Creating…" : "Create admin"}
          </button>
        </div>
      </form>
    </div>
  );
}

function UserDrawer({ row, source, currentUsername, onClose, onChanged }) {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();
  const { record, isLoading, error, reload } = useAdminRecord({
    endpoint: ADMIN_API.user(row.id), collection: "users", recordId: row.id, source, initial: row,
  });
  const user = record || row;
  const role = primaryRole(user);
  const [roleDraft, setRoleDraft] = useState(role);
  const [busy, setBusy] = useState(false);
  const isSelf = currentUsername && currentUsername === user.username;
  const disabled = user.enabled === false;
  const shopUsername = user.shopUsername || user.shop?.username;
  const shopName = user.shopName || user.shop?.shopname || shopUsername;

  const afterChange = () => {
    reload();
    onChanged();
  };

  const saveRole = async () => {
    if (roleDraft === role) return;
    const answer = await confirm({
      title: `Change ${user.username}'s role?`,
      message: roleDraft === "ADMIN"
        ? "Administrators can see and change everything on SocialCart, including other accounts."
        : roleDraft === "SHOP" && !shopUsername
          ? "They become a seller, but they have no shop yet — they still need to register one before they can list products."
          : `They will become a ${ROLE_OPTIONS.find((option) => option.value === roleDraft)?.label}. They need to sign in again for it to apply.`,
      confirmLabel: "Change role",
      tone: roleDraft === "ADMIN" ? "danger" : "default",
    });
    if (!answer) return;
    setBusy(true);
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.userRole(user.id), { method: "PATCH", body: JSON.stringify({ role: roleDraft }) }),
      demo: () => updateDemo("users", user.id, { role: roleDraft, roles: [roleDraft] }),
      success: `${user.username} is now ${roleDraft}.`,
      failure: "The role could not be changed.",
    });
    setBusy(false);
    if (ok) afterChange();
  };

  const toggleEnabled = async () => {
    const enabled = disabled;
    const answer = await confirm({
      title: enabled ? `Enable ${user.username}?` : `Disable ${user.username}?`,
      message: enabled
        ? "They will be able to sign in, order and post again."
        : "They can't sign in, order, post or comment until the account is enabled again.",
      confirmLabel: enabled ? "Enable account" : "Disable account",
      tone: enabled ? "default" : "danger",
      reasonLabel: enabled ? undefined : "Reason",
      reasonRequired: !enabled,
      reasonPlaceholder: "e.g. Repeated spam in comments",
    });
    if (!answer) return;
    setBusy(true);
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.userEnabled(user.id), { method: "PATCH", body: JSON.stringify({ enabled, reason: answer.reason }) }),
      demo: () => updateDemo("users", user.id, { enabled, disabledReason: enabled ? null : answer.reason }),
      success: enabled ? `${user.username} can sign in again.` : `${user.username} has been disabled.`,
    });
    setBusy(false);
    if (ok) afterChange();
  };

  const deleteUser = async () => {
    const answer = await confirm({
      title: `Delete ${user.username}?`,
      message: "This permanently removes the account. Orders are kept for accounting but anonymised. This can't be undone.",
      confirmLabel: "Delete account",
      tone: "danger",
    });
    if (!answer) return;
    setBusy(true);
    const ok = await run({
      source,
      request: () => apiRequest(ADMIN_API.user(user.id), { method: "DELETE" }),
      demo: () => removeDemo("users", user.id),
      success: `${user.username} was deleted.`,
    });
    setBusy(false);
    if (ok) {
      onChanged();
      onClose();
    }
  };

  const recentOrders = Array.isArray(user.recentOrders) ? user.recentOrders : [];

  return (
    <Drawer
      open
      title={user.username}
      subtitle={user.email}
      onClose={onClose}
      footer={(
        <>
          <Link href={`/user/${encodeURIComponent(user.username)}`} className="adm-btn adm-btn-ghost adm-btn-sm">
            <AdminIcon name="external" size={15} /> Public profile
          </Link>
          <span className="adm-spacer" />
          <button type="button" className="adm-btn adm-btn-danger-ghost adm-btn-sm" onClick={deleteUser} disabled={busy || isSelf}>
            <AdminIcon name="trash" size={15} /> Delete
          </button>
          <button type="button" className={`adm-btn adm-btn-sm ${disabled ? "adm-btn-primary" : "adm-btn-danger"}`} onClick={toggleEnabled} disabled={busy || isSelf}>
            <AdminIcon name={disabled ? "check" : "ban"} size={15} /> {disabled ? "Enable" : "Disable"}
          </button>
        </>
      )}
    >
      <div className="adm-drawer-hero">
        <Avatar name={user.username} size={56} />
        <div>
          <strong style={{ fontSize: 16 }}>{user.username}</strong>
          <div className="adm-badges"><RoleBadge role={role} /><StatusBadge status={accountStatus(user)} /></div>
        </div>
      </div>

      {isSelf && <InlineNotice>This is your own account. Role changes, disabling and deletion are turned off here.</InlineNotice>}
      {error && <InlineNotice tone="warning">Showing summary only — {error}</InlineNotice>}
      {disabled && <InlineNotice tone="danger">Disabled{user.disabledReason ? `: ${user.disabledReason}` : " — this account can't sign in."}</InlineNotice>}

      <div className="adm-metrics">
        <div className="adm-metric"><span>Orders</span><strong>{formatNumber(user.ordersCount)}</strong></div>
        <div className="adm-metric"><span>Total spent</span><strong>{formatMoney(user.totalSpent)}</strong></div>
        <div className="adm-metric"><span>Posts</span><strong>{formatNumber(user.postsCount)}</strong></div>
        <div className="adm-metric"><span>Following</span><strong>{formatNumber(user.followingCount)}</strong></div>
      </div>

      <DrawerSection title="Account">
        <DetailList items={[
          ["User ID", user.id],
          ["Email", user.email],
          ["Roles", Array.isArray(user.roles) && user.roles.length ? user.roles.map((item) => (typeof item === "string" ? item : item?.roleName)).join(", ") : role],
          ["Joined", user.createdAt ? formatDateTime(user.createdAt) : null],
          ["Last sign-in", user.lastLoginAt ? `${formatDateTime(user.lastLoginAt)} (${formatRelative(user.lastLoginAt)})` : user.createdAt ? "Never" : null],
          ["Shop", shopUsername ? <Link href={`/shops/${encodeURIComponent(shopUsername)}`}>{shopName}</Link> : null],
        ]} />
      </DrawerSection>

      <DrawerSection title="Role">
        <div className="adm-inline-field">
          <label className="adm-sr-only" htmlFor="user-role">Role</label>
          <select id="user-role" value={roleDraft} onChange={(event) => setRoleDraft(event.target.value)} disabled={busy || isSelf}>
            {ROLE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={saveRole} disabled={busy || isSelf || roleDraft === role}>
            Save role
          </button>
        </div>
      </DrawerSection>

      <DrawerSection title="Recent orders">
        {isLoading && !recentOrders.length ? <span className="adm-skeleton" style={{ width: "60%" }} /> : recentOrders.length ? (
          <ul className="adm-item-list">
            {recentOrders.map((order) => (
              <li key={order.id}>
                <AdminIcon name="receipt" size={18} />
                <span>
                  <Link href={`/admin/orders?search=${encodeURIComponent(order.orderReference || order.id)}`} className="adm-strong-link" title={order.orderReference}>#{shortReference(order.orderReference || order.id)}</Link>
                  <small>{formatDate(order.createdAt)}</small>
                </span>
                <span style={{ display: "grid", justifyItems: "end", gap: 4 }}>
                  <strong className="adm-num">{formatMoney(order.total)}</strong>
                  <StatusBadge status={order.status} />
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="adm-muted" style={{ margin: 0, fontSize: 13.5 }}>No orders yet.</p>}
      </DrawerSection>
    </Drawer>
  );
}

export default function Users({ initialRole, initialEnabled, initialSearch }) {
  const session = useAccountSession();
  const { query, setFilter, setPage, setSize, setSort, setSearch } = useListQuery({
    role: initialRole || "ALL",
    enabled: initialEnabled || "ALL",
    search: initialSearch || "",
    sort: "createdAt,desc",
  });
  const list = useAdminList(LIST, query);
  const [selected, setSelected] = useState(null);
  const [addingAdmin, setAddingAdmin] = useState(false);

  const columns = [
    { key: "user", label: "User", render: (user) => <Identity name={user.username} subtitle={user.email} /> },
    { key: "role", label: "Role", render: (user) => <RoleBadge role={primaryRole(user)} /> },
    { key: "enabled", label: "Status", render: (user) => <StatusBadge status={accountStatus(user)} /> },
    { key: "ordersCount", label: "Orders", align: "right", sortKey: "ordersCount", hideOnMobile: true, render: (user) => <span className="adm-num">{formatNumber(user.ordersCount)}</span> },
    { key: "totalSpent", label: "Spent", align: "right", sortKey: "totalSpent", hideOnMobile: true, render: (user) => <span className="adm-num">{formatMoney(user.totalSpent)}</span> },
    { key: "createdAt", label: "Joined", sortKey: "createdAt", hideOnMobile: true, render: (user) => formatDate(user.createdAt) },
    { key: "lastLoginAt", label: "Last sign-in", sortKey: "lastLoginAt", hideOnMobile: true, render: (user) => <span className="adm-muted">{user.lastLoginAt ? formatRelative(user.lastLoginAt) : "—"}</span> },
    { key: "actions", label: <span className="adm-sr-only">Actions</span>, align: "right", render: (user) => (
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setSelected(user)}>Manage</button>
    ) },
  ];

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Community"
        title="Users"
        description="Every buyer, seller and admin account. Change roles, disable abusive accounts, or remove them."
        actions={(
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAddingAdmin(true)}>
            <AdminIcon name="plus" size={16} /> Add admin
          </button>
        )}
      />
      <DemoNotice source={list.source} error={list.error} onRetry={list.reload} />
      <StatusTabs tabs={ROLE_TABS} value={query.role} counts={list.counts} onChange={(value) => setFilter("role", value)} label="Filter by role" />
      <Toolbar>
        <SearchField value={query.search} onSearch={setSearch} placeholder="Search username or email" label="Search users" />
        <FilterSelect label="Status" value={query.enabled} options={ENABLED_OPTIONS} onChange={(value) => setFilter("enabled", value)} />
      </Toolbar>
      {list.failed ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <DataTable
          caption="Users"
          columns={columns}
          rows={list.rows}
          sort={query.sort}
          onSort={setSort}
          onRowClick={setSelected}
          isLoading={list.isLoading}
          isRefreshing={list.isRefreshing}
          empty={<EmptyState icon="users" title="No users match these filters">Try a different search or clear the status filter.</EmptyState>}
        />
      )}
      <Pagination page={list.page} onPage={setPage} onSize={setSize} />
      {addingAdmin && (
        <AddAdminDialog
          source={list.source}
          onClose={() => setAddingAdmin(false)}
          onCreated={() => {
            setAddingAdmin(false);
            if (query.role !== "ADMIN") setFilter("role", "ADMIN");
            else list.reload();
          }}
        />
      )}
      {selected && (
        <UserDrawer
          key={selected.id}
          row={selected}
          source={list.source}
          currentUsername={session.identity?.username}
          onClose={() => setSelected(null)}
          onChanged={list.reload}
        />
      )}
    </div>
  );
}

/*
Backend API used by this page (all require the ADMIN authority)
Full JSON: admin-api.md § Users · entity changes: entity.md § User
-----------------------------------------------------------------
Entity today: User { id, username, email, password, enabled, roles: Set<Role{ roleName }> }
To add:       createdAt, lastLoginAt, disabledReason

GET /api/admin/users?page=0&size=20&sort=createdAt,desc&search=nad&role=USER&enabled=true
  search:  username or email (contains, case-insensitive)
  role:    USER | SHOP | ADMIN   (user has a Role with this roleName; SELLER counts as SHOP)
  enabled: true | false
  sort:    createdAt | lastLoginAt | ordersCount | totalSpent
  Row: { id, username, email, enabled, role, roles: ["USER"], createdAt, lastLoginAt,
         ordersCount, totalSpent, postsCount, followingCount,   // computed with COUNT/SUM queries
         shopId, shopName, shopUsername }                       // from the Shop whose user is this user
  Never return the password hash.

POST /api/admin/users                  Body: { "username": "rafi", "email": "rafi@x.com", "password": "..." }
  Creates a new ADMIN account (the "Add admin" button). 201 -> user row.
  400 { message, errors: { field: reason } } for invalid input; 409 when the username or email exists.
  Public sign-up (/auth/register) refuses role ADMIN, so this is the only way to add admins.

GET /api/admin/users/counts
  { "ALL": 2840, "USER": 2652, "SHOP": 184, "ADMIN": 4 }

GET /api/admin/users/{id}
  Row + "disabledReason",
        "recentOrders": [ { id, orderReference, total, status, paymentStatus, createdAt } ]  // latest 5
        "shop": { id, shopname, username, status, verified } | null

PATCH /api/admin/users/{id}/role        Body: { "role": "SHOP" }
  Replaces user.roles with the single Role from roleRepository.findByRoleName(role).
  409 for your own account or when it would remove the last ADMIN. 200 -> updated row.

PATCH /api/admin/users/{id}/enabled     Body: { "enabled": false, "reason": "Repeated spam" }
  Sets User.enabled (+ disabledReason). Login already fails for disabled users
  (DaoAuthenticationProvider -> DisabledException); also reject their existing JWTs.
  reason required when disabling. 409 for your own account. 200 -> updated row.

DELETE /api/admin/users/{id}   -> 204
  Keep their orders (set Orders.user = null). Delete follows, likes, saves, comments,
  posts and reviews first (foreign keys). 409 for your own account, or for a shop
  owner whose shop still exists (delete the shop first).
*/
