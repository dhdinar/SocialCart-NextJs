"use client";

import { useMemo } from "react";
import {
  buildCategoryTree,
  findCategoryPath,
  getCategoryId,
  getCategoryParentId,
} from "../../lib/catalog";

function getChildren(categories, parentId) {
  return categories.filter(
    (category) => getCategoryParentId(category) === String(parentId || ""),
  );
}

export default function CategoryHierarchyPicker({
  categories,
  value,
  onChange,
  required = false,
  mode = "full-path",
}) {
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const path = useMemo(
    () => findCategoryPath(categories, value),
    [categories, value],
  );
  const selectedCategory = path[path.length - 1];
  const childCategories = selectedCategory
    ? getChildren(categories, selectedCategory.id)
    : tree;

  if (mode === "cascade") {
    return (
      <div className="category-picker category-picker-cascade" aria-label="Browse categories">
        <div className="category-selection-area" aria-live="polite">
          <div className="category-selection-trail">
            <button
              type="button"
              className={
                path.length === 0
                  ? "category-selection-chip all active"
                  : "category-selection-chip all"
              }
              onClick={() => onChange("")}
            >
              All
            </button>
            {path.length === 0
              ? childCategories.map((category) => (
                  <button
                    type="button"
                    className="category-selection-chip category-parent-chip"
                    key={getCategoryId(category)}
                    onClick={() => onChange(getCategoryId(category))}
                  >
                    {category.name}
                  </button>
                ))
              : path.map((category, index) => (
                  <span key={getCategoryId(category)}>
                    <button
                      type="button"
                      className="category-selection-chip"
                      onClick={() => onChange(getCategoryId(category))}
                    >
                      {category.name}
                    </button>
                  </span>
                ))}
            {path.length > 0 &&
              childCategories.length > 0 &&
              childCategories.map((category) => (
                <button
                  type="button"
                  className="category-child-button"
                  key={getCategoryId(category)}
                  onClick={() => onChange(getCategoryId(category))}
                >
                  {category.name}
                </button>
              ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="category-picker">
      <select
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        aria-label="Product category"
      >
        <option value="">Select a category</option>
        {categories.map((category) => (
          <option key={getCategoryId(category)} value={getCategoryId(category)}>
            {findCategoryPath(categories, category.id)
              .map((item) => item.name)
              .join(" > ")}
          </option>
        ))}
      </select>
    </div>
  );
}
