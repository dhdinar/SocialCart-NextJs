"use client";

import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import { buildCategoryTree, fetchCategoryHierarchy, getCategoryId, getErrorMessage } from "../../lib/catalog";
import { DEMO_ENABLED, describeApiFailure } from "../_lib/adminApi";
import { addDemo, getDemoCollection, removeDemo, updateDemo } from "../_lib/demoData";
import { useAdminAction, useAdminFeedback } from "../_components/AdminFeedback";
import { AdminIcon, DemoNotice, EmptyState, ErrorState, PageHeader, SearchField, formatNumber } from "../_components/AdminUi";

function collectDescendants(categories, rootId) {
  const ids = new Set([String(rootId)]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const category of categories) {
      if (category.parentId != null && ids.has(String(category.parentId)) && !ids.has(getCategoryId(category))) {
        ids.add(getCategoryId(category));
        grew = true;
      }
    }
  }
  return ids;
}

function filterTree(nodes, text) {
  if (!text) return nodes;
  return nodes.flatMap((node) => {
    const children = filterTree(node.children, text);
    return String(node.name || "").toLowerCase().includes(text) || children.length ? [{ ...node, children }] : [];
  });
}

function CategoryTree({ nodes, collapsed, onToggle, editingId, onEdit, onDelete, onAddChild }) {
  return (
    <ul>
      {nodes.map((category) => {
        const id = getCategoryId(category);
        const hasChildren = category.children.length > 0;
        const isOpen = !collapsed.has(id);
        return (
          <li key={id}>
            <div className={`adm-tree-row ${editingId === id ? "is-editing" : ""}`}>
              {hasChildren ? (
                <button type="button" className="adm-tree-toggle" aria-expanded={isOpen} aria-label={`${isOpen ? "Collapse" : "Expand"} ${category.name}`} onClick={() => onToggle(id)}>
                  <AdminIcon name="chevronDown" size={15} />
                </button>
              ) : <span className="adm-tree-spacer" />}
              <span className="adm-tree-name">
                {category.name}
                <small>
                  {hasChildren ? `${category.children.length} sub` : ""}
                  {hasChildren && category.productCount != null ? " · " : ""}
                  {category.productCount != null ? `${formatNumber(category.productCount)} products` : ""}
                </small>
              </span>
              <span className="adm-tree-actions">
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => onAddChild(category)}>
                  <AdminIcon name="plus" size={14} /> Sub
                </button>
                <button type="button" className="adm-icon-btn" aria-label={`Edit ${category.name}`} onClick={() => onEdit(category)}>
                  <AdminIcon name="edit" size={15} />
                </button>
                <button type="button" className="adm-icon-btn" aria-label={`Delete ${category.name}`} onClick={() => onDelete(category)}>
                  <AdminIcon name="trash" size={15} />
                </button>
              </span>
            </div>
            {hasChildren && isOpen && (
              <CategoryTree nodes={category.children} collapsed={collapsed} onToggle={onToggle} editingId={editingId}
                onEdit={onEdit} onDelete={onDelete} onAddChild={onAddChild} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function CategoryManagement() {
  const { confirm } = useAdminFeedback();
  const run = useAdminAction();
  const [state, setState] = useState({ status: "loading", categories: [], source: "api", error: "" });
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [saving, setSaving] = useState(false);
  const { categories, source } = state;

  useEffect(() => {
    let active = true;
    fetchCategoryHierarchy(apiRequest)
      .then((list) => ({ categories: list, source: "api", error: "" }))
      .catch((cause) => {
        if (!DEMO_ENABLED) throw cause;
        return { categories: getDemoCollection("categories").map((category) => ({ ...category })), source: "demo", error: describeApiFailure(cause) };
      })
      .then((result) => {
        if (active) setState({ status: "ready", ...result });
      })
      .catch((cause) => {
        if (active) setState({ status: "error", categories: [], source: "api", error: getErrorMessage(cause, "Could not load categories.") });
      });
    return () => { active = false; };
  }, [attempt]);

  const reload = () => setAttempt((value) => value + 1);
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const searchText = search.trim().toLowerCase();
  const visibleTree = useMemo(() => filterTree(tree, searchText), [tree, searchText]);
  const blockedParents = useMemo(() => (editing ? collectDescendants(categories, editing.id) : new Set()), [categories, editing]);
  const parentOptions = categories
    .filter((category) => !blockedParents.has(getCategoryId(category)))
    .map((category) => ({ value: getCategoryId(category), label: category.path || category.name }))
    .sort((left, right) => left.label.localeCompare(right.label));

  const resetForm = () => {
    setName("");
    setParentId("");
    setEditing(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    let ok;
    if (editing) {
      const newParent = parentId ? Number(parentId) : null;
      ok = await run({
        source,
        request: () => apiRequest(`${API_ENDPOINTS.adminCategories}/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({ name: trimmed, parentId: newParent }),
        }),
        demo: () => updateDemo("categories", editing.id, { name: trimmed, parentId: newParent }),
        success: `"${trimmed}" updated.`,
        failure: "Category operation failed.",
      });
    } else if (parentId) {
      ok = await run({
        source,
        request: () => apiRequest(`${API_ENDPOINTS.adminCategories}/${parentId}/subcategories`, {
          method: "POST",
          body: JSON.stringify({ name: trimmed }),
        }),
        demo: () => addDemo("categories", { name: trimmed, parentId: Number(parentId), productCount: 0 }),
        success: `"${trimmed}" created.`,
        failure: "Category operation failed.",
      });
    } else {
      ok = await run({
        source,
        request: () => apiRequest(API_ENDPOINTS.adminCategories, {
          method: "POST",
          body: JSON.stringify({ name: trimmed }),
        }),
        demo: () => addDemo("categories", { name: trimmed, parentId: null, productCount: 0 }),
        success: `"${trimmed}" created.`,
        failure: "Category operation failed.",
      });
    }
    setSaving(false);
    if (ok) {
      resetForm();
      reload();
    }
  };

  const editCategory = (category) => {
    setEditing(category);
    setName(category.name || "");
    setParentId(category.parentId == null ? "" : String(category.parentId));
  };

  const addChild = (category) => {
    setEditing(null);
    setName("");
    setParentId(String(category.id));
  };

  const deleteCategory = async (category) => {
    const hasChildren = categories.some((item) => String(item.parentId) === String(category.id));
    const answer = await confirm({
      title: `Delete "${category.name}"?`,
      message: hasChildren
        ? "This category has subcategories. The backend may reject deleting categories that still have children or products."
        : "The backend may reject categories that still have products.",
      confirmLabel: "Delete category",
      tone: "danger",
    });
    if (!answer) return;
    const ok = await run({
      source,
      request: () => apiRequest(`${API_ENDPOINTS.adminCategories}/${category.id}`, { method: "DELETE" }),
      demo: () => {
        if (hasChildren) throw new Error("Move or delete its subcategories first.");
        removeDemo("categories", category.id);
      },
      success: `"${category.name}" deleted.`,
      failure: "Category could not be deleted.",
    });
    if (ok) {
      if (editing?.id === category.id) resetForm();
      reload();
    }
  };

  const toggle = (id) => setCollapsed((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const rootCount = tree.length;

  return (
    <div className="adm-page">
      <PageHeader
        eyebrow="Marketplace"
        title="Categories"
        description="The category tree shoppers browse and sellers file products under."
        actions={state.status === "ready" && (
          <span className="adm-muted" style={{ fontSize: 13.5 }}>
            {formatNumber(categories.length)} categories · {formatNumber(rootCount)} main
          </span>
        )}
      />
      <DemoNotice source={source} error={state.error} onRetry={reload} />

      {state.status === "error" ? <ErrorState message={state.error} onRetry={reload} /> : (
        <div className="adm-split">
          <section className="adm-card" aria-labelledby="tree-title">
            <div className="adm-card-heading">
              <div>
                <h2 id="tree-title">Category hierarchy</h2>
                <p>Hover a category to add a subcategory, rename or move it.</p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setCollapsed(new Set())}>Expand all</button>
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm"
                  onClick={() => setCollapsed(new Set(categories.filter((category) => categories.some((child) => String(child.parentId) === getCategoryId(category))).map(getCategoryId)))}>
                  Collapse all
                </button>
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <SearchField value={search} onSearch={setSearch} placeholder="Find a category" label="Find a category" />
            </div>
            {state.status === "loading" ? (
              <div role="status" style={{ display: "grid", gap: 10 }}>
                <span className="adm-sr-only">Loading categories</span>
                {[0, 1, 2, 3].map((index) => <span key={index} className="adm-skeleton" style={{ height: 34 }} />)}
              </div>
            ) : visibleTree.length ? (
              <div className="adm-tree">
                <CategoryTree
                  nodes={visibleTree}
                  collapsed={searchText ? new Set() : collapsed}
                  onToggle={toggle}
                  editingId={editing ? String(editing.id) : null}
                  onEdit={editCategory}
                  onDelete={deleteCategory}
                  onAddChild={addChild}
                />
              </div>
            ) : (
              <EmptyState icon="tree" title={searchText ? "No categories match" : "No categories yet"}>
                {searchText ? "Try another name." : "Create your first main category with the form."}
              </EmptyState>
            )}
          </section>

          <aside className="adm-card" aria-labelledby="category-form-title">
            <form className="adm-form-stack" onSubmit={submit}>
              <div>
                <h2 id="category-form-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 650 }}>
                  {editing ? `Edit "${editing.name}"` : parentId ? "New subcategory" : "New main category"}
                </h2>
                <p className="adm-muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                  {editing ? "Rename it or move it under another parent." : "Leave the parent empty to create a main category."}
                </p>
              </div>
              <label className="adm-field">
                <span>Name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} placeholder="e.g. Sneakers" />
              </label>
              <label className="adm-field">
                <span>Parent category</span>
                <select value={parentId} onChange={(event) => setParentId(event.target.value)}>
                  <option value="">None (main category)</option>
                  {parentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                {editing && <small>A category can&apos;t be moved under itself or its own subcategories.</small>}
              </label>
              <div className="adm-form-actions">
                <button type="submit" className="adm-btn adm-btn-primary" disabled={saving || !name.trim()}>
                  {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
                </button>
                {(editing || parentId || name) && <button type="button" className="adm-btn adm-btn-ghost" onClick={resetForm}>Cancel</button>}
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}

/*
Backend API used by this page — ALL FOUR ALREADY EXIST in CategoryController
Full JSON: admin-api.md § Categories
----------------------------------------------------------------------------
Entity: Category { id, name, parent, subcategories }
DTO:    CategoryResponseDto { id, name, parentId, path }

GET /api/categories                       (PUBLIC)
  200: [ { "id": 1, "name": "Women", "parentId": null, "path": "Women" } ]   // root categories only
  The page then walks GET /api/categories/{id}/subcategories for each node.
  Optional: add "productCount" to CategoryResponseDto so the tree can show it.

POST /api/admin/categories                (hasAuthority('ADMIN'))
  Body: { "name": "Footwear" }                    -> 200 CategoryResponseDto

POST /api/admin/categories/{parentId}/subcategories   (hasAuthority('ADMIN'))
  Body: { "name": "Sneakers" }                    -> 200 CategoryResponseDto

PUT /api/admin/categories/{id}            (hasAuthority('ADMIN'))
  Body: { "name": "Sneakers", "parentId": 4 }     // parentId null = main category
  -> 200 CategoryResponseDto. 400 "Circular category hierarchy" when moved under itself.

DELETE /api/admin/categories/{id}         (hasAuthority('ADMIN'))
  -> 204. 400 "Delete child categories first" / "Category has products".

Errors from CategoryService are IllegalArgumentException. Both CategoryExceptionHandler
({ "error": "..." }) and GlobalException ({ "message": "Invalid product request", ... })
handle that type, so which body you get is undefined — keep one handler that returns
{ "message": "..." }. (The admin UI reads both shapes.)
Still to add: an AdminAuditLog row for each call (CATEGORY_CREATED / _UPDATED / _DELETED).
*/
