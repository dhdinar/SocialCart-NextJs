import { buildCategoryTree, getCategoryId, getProductImage } from "../lib/catalog";

const ASSETS = "/images/ehome/";
const normalize = (value) => String(value || "").trim().toLowerCase();

function fallbackImage(category, parent) {
  const name = normalize(category.name);
  if (/footwear|shoe|sneaker|sandal/.test(name))
    return `${ASSETS}categories/footwear.webp`;
  if (/accessor|bag|jewel/.test(name))
    return `${ASSETS}${normalize(parent.name) === "men" ? "promo-sunglasses-v2.webp" : "promo-bag-v2.webp"}`;
  if (/boys|girls|kids/.test(name) || normalize(parent.name) === "kids")
    return `${ASSETS}categories/kids.webp`;
  return `${ASSETS}wardrobe.jpg`;
}

export function buildSubcategoryCollections(categories, products) {
  return buildCategoryTree(categories).flatMap((root) =>
    root.children
      .filter((parent) => parent.children.length > 0)
      .map((parent) => ({
        id: getCategoryId(parent),
        name: parent.name,
        rootName: root.name,
        categories: parent.children.map((category) => {
          const ids = new Set();
          const collectIds = (node) => {
            ids.add(getCategoryId(node));
            node.children.forEach(collectIds);
          };
          collectIds(category);
          const product = products.find(
            (item) =>
              ids.has(String(item.categoryId ?? item.category?.id ?? "")) &&
              getProductImage(item),
          );
          const image = category.imageUrl || category.image;
          return {
            id: getCategoryId(category),
            name: category.name,
            imageUrl:
              (typeof image === "string" && image) ||
              getProductImage(product) ||
              fallbackImage(category, parent),
          };
        }),
      })),
  );
}
