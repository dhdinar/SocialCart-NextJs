export function getProducts(data) {
  return Array.isArray(data)
    ? data
    : Array.isArray(data?.products)
      ? data.products
      : [];
}

export function getCategories(data) {
  return Array.isArray(data)
    ? data
    : Array.isArray(data?.categories)
      ? data.categories
      : Array.isArray(data?.subcategories)
        ? data.subcategories
      : [];
}

export async function fetchCategoryHierarchy(request) {
  const roots = getCategories(await request("/api/categories"));
  if (!roots.length) return [];

  // Some backend responses already contain every level.
  if (roots.some((category) => category.parentId != null)) return roots;

  const allCategories = [];
  const visited = new Set();
  const loadChildren = async (category) => {
    const id = getCategoryId(category);
    if (!id || visited.has(id)) return;
    visited.add(id);
    allCategories.push(category);

    const children = getCategories(
      await request(`/api/categories/${encodeURIComponent(id)}/subcategories`),
    );
    for (const child of children) await loadChildren(child);
  };

  for (const root of roots) await loadChildren(root);
  return allCategories;
}

export function getCategoryId(category) {
  return category?.id == null ? "" : String(category.id);
}

export function getCategoryParentId(category) {
  return category?.parentId == null ? "" : String(category.parentId);
}

export function buildCategoryTree(categories) {
  const nodes = new Map(
    categories.map((category) => [
      getCategoryId(category),
      { ...category, children: [] },
    ]),
  );
  const roots = [];

  nodes.forEach((category) => {
    const parent = nodes.get(getCategoryParentId(category));
    if (parent) parent.children.push(category);
    else roots.push(category);
  });

  const sortNodes = (items) => {
    items.sort((left, right) =>
      String(left.name || "").localeCompare(String(right.name || "")),
    );
    items.forEach((item) => sortNodes(item.children));
    return items;
  };

  return sortNodes(roots);
}

export function findCategoryPath(categories, categoryId) {
  const byId = new Map(categories.map((category) => [getCategoryId(category), category]));
  const path = [];
  let current = byId.get(String(categoryId));
  const seen = new Set();

  while (current && !seen.has(getCategoryId(current))) {
    path.unshift(current);
    seen.add(getCategoryId(current));
    current = byId.get(getCategoryParentId(current));
  }

  return path;
}

export function getProductImages(product) {
  if (Array.isArray(product?.images) && product.images.length) return product.images;
  if (Array.isArray(product?.imageUrls) && product.imageUrls.length) {
    return product.imageUrls;
  }
  if (Array.isArray(product?.image)) return product.image;
  if (product?.image) return [product.image];
  return product?.imageUrl ? [product.imageUrl] : [];
}

export function getProductImage(product) {
  const image = getProductImages(product)[0];
  if (typeof image === "string") return image;
  return image?.url || image?.imageUrl || image?.src || "";
}

export function getShopImage(shop) {
  const candidates = [
    shop?.logo,
    shop?.logoUrl,
    shop?.image,
    shop?.imageUrl,
    shop?.avatar,
    shop?.avatarUrl,
  ];
  for (const candidate of candidates) {
    const source = typeof candidate === "string"
      ? candidate
      : candidate?.url || candidate?.imageUrl || candidate?.src;
    if (typeof source === "string" && source.trim()) return source.trim();
  }
  return "";
}

export function formatCategoryPath(product, categories = []) {
  if (product?.categoryPath) {
    return Array.isArray(product.categoryPath)
      ? product.categoryPath.map((item) => item.name || item).join(" / ")
      : product.categoryPath;
  }
  if (product?.path) return product.path;
  if (categories.length && product?.categoryId != null) {
    return findCategoryPath(categories, product.categoryId)
      .map((category) => category.name)
      .join(" / ");
  }
  return product?.category || "";
}

export function getErrorMessage(error, fallback = "Something went wrong.") {
  if (error?.data && typeof error.data === "object") {
    const validationErrors = error.data.errors;
    if (Array.isArray(validationErrors)) return validationErrors.join(" ");
    if (validationErrors && typeof validationErrors === "object") {
      return Object.entries(validationErrors)
        .map(([field, message]) => `${field}: ${message}`)
        .join(" ");
    }
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

export function getStoredRole() {
  if (typeof window === "undefined") return "";
  const storedRole =
    window.localStorage.getItem("role") ||
    window.sessionStorage.getItem("role") ||
    "";
  if (storedRole) return storedRole.replace(/^ROLE_/i, "").toUpperCase();

  const token =
    window.localStorage.getItem("jwt") ||
    window.sessionStorage.getItem("jwt");
  try {
    const claims = JSON.parse(window.atob(token.split(".")[1]));
    const role = Array.isArray(claims.role)
      ? claims.role[0]
      : claims.role || claims.roles || claims.authorities;
    return String(role || "").replace(/^ROLE_/i, "").toUpperCase();
  } catch {
    return "";
  }
}
