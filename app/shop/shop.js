"use client";

//hii

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import {
  fetchCategoryHierarchy,
  findCategoryPath,
  getErrorMessage,
  getProductImages,  
  getProducts,
} from "../lib/catalog";
import CategoryHierarchyPicker from "../components/categories/CategoryHierarchyPicker";
import "../commerce.css";
import "./shop.css";

const CATEGORY_PAGE_SIZE = 12;

function ProductCard({ product, accountShell = false }) {
  const image = getProductImages(product)[0];
  return (
    <article className="product-card">
      <Link
        href={`/shop/product/${product.id}${accountShell ? "?accountShell=true" : ""}`}
      >
        <div className="product-card-media">
          {image ? (
            <img
              className="product-card-image"
              src={image}
              alt={product.name}
              loading="lazy"
            />
          ) : (
            <div className="product-card-image shop-image-placeholder">
              No image available
            </div>
          )}
          <span className="product-card-view">View Product ↗</span>
        </div>
        <div className="product-card-content">
          <div className="product-card-topline">
            <span className="product-shop">{product.shop}</span>
          </div>
          <div className="product-card-titleline">
            <h3>{product.name}</h3>
          </div>
          <div className="product-card-bottomline">
            <span className="product-price">
              {product.discountPrice != null &&
              Number(product.discountPrice) < Number(product.price) ? (
                <>
                  <del>${product.price}</del> ${product.discountPrice}
                </>
              ) : (
                `$${product.price}`
              )}
            </span>
            <span className="product-rating">★ {product.rating ?? "—"}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function Shop({ fullCategoryId = "", accountShell = false }) {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState(fullCategoryId);
  const [sort, setSort] = useState("featured");
  const [visibleProductCount, setVisibleProductCount] =
    useState(CATEGORY_PAGE_SIZE);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const isFullPage = Boolean(fullCategoryId);
  const suffix = accountShell ? "?accountShell=true" : "";
  const shopHref = `/shop${suffix}`;
  const categoryHref = (id) =>
    `/shop?categoryId=${encodeURIComponent(id)}${accountShell ? "&accountShell=true" : ""}`;

  useEffect(() => {
    let mounted = true;
    fetchCategoryHierarchy(apiRequest)
      .then((data) => {
        if (mounted) setCategories(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const query =
      categoryId && categoryId !== "uncategorized"
        ? `?categoryId=${encodeURIComponent(categoryId)}`
        : "";
    apiRequest(`${API_ENDPOINTS.products}${query}`)
      .then((data) => {
        if (!mounted) return;
        const items = getProducts(data);
        setProducts(
          categoryId === "uncategorized"
            ? items.filter((item) => item.categoryId == null)
            : items,
        );
        setError("");
      })
      .catch((cause) => {
        if (mounted) setError(getErrorMessage(cause, "Cannot load the shop."));
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [categoryId]);

  const selectCategory = (id) => {
    if (isFullPage) router.push(id ? categoryHref(id) : shopHref);
    else if (id !== categoryId) {
      setIsLoading(true);
      setCategoryId(id);
    }
  };
  const sortedProducts = [...products].sort((left, right) => {
    const price = (product) => Number(product.discountPrice ?? product.price);
    if (sort === "price-low") return price(left) - price(right);
    if (sort === "price-high") return price(right) - price(left);
    if (sort === "rating")
      return Number(right.rating || 0) - Number(left.rating || 0);
    return 0;
  });
  const visibleProducts = sortedProducts.slice(0, visibleProductCount);
  const hasMoreProducts = visibleProductCount < sortedProducts.length;
  const selectedCategory = categories.find(
    (category) => String(category.id) === categoryId,
  );
  const selectedName =
    selectedCategory?.name ||
    (categoryId === "uncategorized"
      ? "More discoveries"
      : products[0]?.category) ||
    "Category";
  const groups = new Map();
  sortedProducts.forEach((product) => {
    const root = findCategoryPath(categories, product.categoryId)[0];
    const id =
      categoryId || String(root?.id ?? product.categoryId ?? "uncategorized");
    const name = categoryId
      ? selectedName
      : root?.name || product.category || "More discoveries";
    if (!groups.has(id)) groups.set(id, { id, name, products: [] });
    groups.get(id).products.push(product);
  });

  return (
    <main className="commerce-page shop-browse-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div>
            <p className="commerce-eyebrow"></p>
            <h1>{isFullPage ? selectedName : "Good products & great shops"}</h1>
          </div>
          <label className="sort-control">
            Sort
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setVisibleProductCount(CATEGORY_PAGE_SIZE);
              }}
            >
              <option value="featured">Featured</option>
              <option value="rating">Top rated</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
        {categories.length > 0 && (
          <div className="category-navigation">
            <CategoryHierarchyPicker
              categories={categories}
              value={categoryId}
              onChange={selectCategory}
              mode="cascade"
            />
          </div>
        )}
        {isLoading ? (
          <div className="empty-state" role="status">
            <p>Loading products...</p>
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <h2>Unable to load products</h2>
            <p>{error}</p>
            <button
              className="commerce-button"
              type="button"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="empty-state" role="status">
            <h2>No products available</h2>
            <p>There are no products available in this category right now.</p>
            <Link href={shopHref} className="commerce-button light">
              Back to shop
            </Link>
          </div>
        ) : isFullPage ? (
          <section aria-label={`${selectedName} products`}>
            <div className="shop-results-count">
              {sortedProducts.length}{" "}
              {sortedProducts.length === 1 ? "product" : "products"}
            </div>
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  product={product}
                  accountShell={accountShell}
                  key={product.id}
                />
              ))}
            </div>
            {hasMoreProducts && (
              <div className="shop-show-all-row">
                <button
                  className="shop-show-all"
                  type="button"
                  onClick={() =>
                    setVisibleProductCount(
                      (count) => count + CATEGORY_PAGE_SIZE,
                    )
                  }
                >
                  Show more <span aria-hidden="true">↓</span>
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="shop-category-sections">
            {Array.from(groups.values()).map((group) => (
              <section
                className="shop-category-section"
                aria-labelledby={`category-${group.id}`}
                key={group.id}
              >
                <div className="shop-section-heading">
                  <div>
                    <p className="commerce-eyebrow">Discover the collection</p>
                    <h2 id={`category-${group.id}`}>{group.name}</h2>
                  </div>
                  <span className="shop-category-count">
                    {group.products.length}{" "}
                    {group.products.length === 1 ? "product" : "products"}
                  </span>
                </div>
                <div className="product-grid shop-category-preview">
                  {group.products.slice(0, 9).map((product) => (
                    <ProductCard
                      product={product}
                      accountShell={accountShell}
                      key={product.id}
                    />
                  ))}
                </div>
                <div className="shop-show-all-row">
                  <Link
                    href={categoryHref(group.id)}
                    className="shop-show-all"
                    aria-label={`Show all products in ${group.name}`}
                  >
                    Show all <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
