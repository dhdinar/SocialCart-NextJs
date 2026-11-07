"use client";

import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import {
  buildCategoryTree,
  fetchCategoryHierarchy,
  getErrorMessage,
  getCategoryId,
  getStoredRole,
} from "../../lib/catalog";
import "../../commerce.css";

function CategoryTree({ nodes, onEdit, onDelete, onAddChild }) {
  return (
    <ul className="category-tree">
      {nodes.map((category) => (
        <li key={getCategoryId(category)}>
          <div className="category-tree-row">
            <span>{category.name}</span>
            <div className="category-tree-actions">
              <button type="button" onClick={() => onAddChild(category)}>Add subcategory</button>
              <button type="button" onClick={() => onEdit(category)}>Edit</button>
              <button type="button" onClick={() => onDelete(category)}>Delete</button>
            </div>
          </div>
          {category.children.length > 0 && <CategoryTree nodes={category.children} onEdit={onEdit} onDelete={onDelete} onAddChild={onAddChild} />}
        </li>
      ))}
    </ul>
  );
}

export default function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [role] = useState(() => getStoredRole());
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  const loadCategories = () => fetchCategoryHierarchy(apiRequest).then(setCategories);

  useEffect(() => {
    if (role !== "ADMIN") return;
    loadCategories()
      .catch((cause) => setMessage(getErrorMessage(cause, "Could not load categories.")))
      .finally(() => setIsLoading(false));
  }, [role]);

  const resetForm = () => {
    setName("");
    setParentId("");
    setEditing(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (!name.trim()) return;
    try {
      if (editing) {
        await apiRequest(`${API_ENDPOINTS.adminCategories}/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({ name: name.trim(), parentId: parentId ? Number(parentId) : null }),
        });
      } else if (parentId) {
        await apiRequest(`${API_ENDPOINTS.adminCategories}/${parentId}/subcategories`, {
          method: "POST",
          body: JSON.stringify({ name: name.trim() }),
        });
      } else {
        await apiRequest(API_ENDPOINTS.adminCategories, {
          method: "POST",
          body: JSON.stringify({ name: name.trim() }),
        });
      }
      await loadCategories();
      setMessage(editing ? "Category updated." : "Category created.");
      resetForm();
    } catch (cause) {
      setMessage(getErrorMessage(cause, "Category operation failed."));
    }
  };

  const editCategory = (category) => {
    setEditing(category);
    setName(category.name || "");
    setParentId(category.parentId == null ? "" : String(category.parentId));
    setMessage("");
  };

  const addChild = (category) => {
    setEditing(null);
    setName("");
    setParentId(String(category.id));
    setMessage("");
  };

  const deleteCategory = async (category) => {
    if (!window.confirm(`Delete "${category.name}"? The backend may reject categories with products or children.`)) return;
    try {
      await apiRequest(`${API_ENDPOINTS.adminCategories}/${category.id}`, { method: "DELETE" });
      await loadCategories();
      setMessage("Category deleted.");
    } catch (cause) {
      setMessage(getErrorMessage(cause, "Category could not be deleted."));
    }
  };

  if (role !== "ADMIN" && !isLoading) {
    return <main className="commerce-page"><div className="commerce-shell empty-state" role="alert"><h2>Admin access required</h2><p>Only ADMIN users can manage categories.</p></div></main>;
  }
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading"><div><p className="commerce-eyebrow">Platform control</p><h1>Category management</h1></div></div>
        {message && <p className="form-error" role="alert">{message}</p>}
        <form className="form-panel category-form" onSubmit={submit}>
          <h2>{editing ? `Rename or move ${editing.name}` : "Create category"}</h2>
          <div className="form-grid">
            <div className="form-field"><label htmlFor="category-name">Name</label><input id="category-name" value={name} onChange={(event) => setName(event.target.value)} required /></div>
            <div className="form-field"><label htmlFor="category-parent">Parent category</label><select id="category-parent" value={parentId} onChange={(event) => setParentId(event.target.value)}><option value="">Main category</option>{categories.filter((category) => category.id !== editing?.id).map((category) => <option key={category.id} value={category.id}>{category.path || category.name}</option>)}</select></div>
          </div>
          <div className="category-form-actions"><button type="submit" className="commerce-button">{editing ? "Save category" : "Create category"}</button>{editing && <button type="button" className="commerce-button light" onClick={resetForm}>Cancel</button>}</div>
        </form>
        <div className="dashboard-card category-tree-panel">
          <h2>Category hierarchy</h2>
          {isLoading ? <p>Loading categories...</p> : tree.length ? <CategoryTree nodes={tree} onEdit={editCategory} onDelete={deleteCategory} onAddChild={addChild} /> : <p>No categories yet.</p>}
        </div>
      </div>
    </main>
  );
}
