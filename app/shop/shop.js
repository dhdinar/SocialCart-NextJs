"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import {
  fetchCategoryHierarchy,
  findCategoryPath,
  getErrorMessage,
  getProductImage,
  getProducts,
} from "../lib/catalog";
import CategoryHierarchyPicker from "../components/categories/CategoryHierarchyPicker";
import { getStoredCart, saveCart } from "../shopData";
import "../commerce.css";
import "./shop.css";

const PAGE_SIZE = 12;
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const textOf = (value) =>
  typeof value === "object" && value !== null
    ? value.shopname || value.shopName || value.name || ""
    : String(value ?? "");
const shopName = (product) => textOf(product.shop) || product.shopName || "";
const regularPrice = (product) =>
  product.price == null || product.price === "" ? NaN : Number(product.price);
const priceOf = (product) => {
  const original = regularPrice(product);
  const discount =
    product.discountPrice == null || product.discountPrice === ""
      ? NaN
      : Number(product.discountPrice);
  return Number.isFinite(discount) && discount >= 0 && discount < original
    ? discount
    : original;
};
const isOnSale = (product) => priceOf(product) < regularPrice(product);

function Icon({ name = "arrow", ...props }) {
  const paths = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    bag: (
      <>
        <path d="M5 7h14l1 14H4L5 7Z" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    check: <path d="m5 12 4 4L19 6" />,
    cart: (
      <>
        <path d="M2 3h3l2.5 12h11L21 7H6" />
        <circle cx="9" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    spark: (
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
    ),
    chevron: <path d="m9 5 7 7-7 7" />,
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8" cy="8" r="1.5" />
        <path d="m3 17 6-6 4 4 3-3 5 5" />
      </>
    ),
  };
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.arrow}
    </svg>
  );
}

export function ProductCard({ product, accountShell = false, formatPrice = (value) => money.format(value) }) {
  const image = getProductImage(product);
  const [failedImage, setFailedImage] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const [added, setAdded] = useState(false);
  const price = priceOf(product);
  const sale = isOnSale(product);
  const saving = sale
    ? Math.round((1 - price / regularPrice(product)) * 100)
    : 0;
  const rating = Number(product.rating);
  const unavailable =
    !Number.isFinite(price) ||
    price < 0 ||
    (product.stockQuantity != null && Number(product.stockQuantity) <= 0);
  const addToCart = () => {
    try {
      const stored = getStoredCart();
      const cart = Array.isArray(stored) ? stored : [];
      const existing = cart.find(
        (item) => String(item.id) === String(product.id),
      );
      const quantity = Math.max(0, Number(existing?.quantity) || 0) + 1;
      if (
        product.stockQuantity != null &&
        quantity > Number(product.stockQuantity)
      ) {
        setCartMessage("All available stock is already in your cart.");
        setAdded(false);
        return;
      }
      const item = {
        ...product,
        shop: shopName(product),
        price,
        image,
        quantity,
      };
      saveCart(
        existing
          ? cart.map((entry) =>
              String(entry.id) === String(product.id) ? item : entry,
            )
          : [...cart, item],
      );
      setAdded(true);
      setCartMessage(
        `${product.name || "Product"} added to your cart (${quantity}).`,
      );
    } catch {
      setAdded(false);
      setCartMessage("Your cart could not be saved. Please try again.");
    }
  };

  return (
    <article className="product-card">
      <Link
        href={`/shop/product/${encodeURIComponent(product.id)}${accountShell ? "?accountShell=true" : ""}`}
      >
        <div className="product-card-media">
          {image && image !== failedImage ? (
            <Image
              className="product-card-image"
              src={image}
              alt={product.name || "Product"}
              fill
              sizes="(max-width: 800px) 50vw, (max-width: 1100px) 33vw, 280px"
              unoptimized
              onError={() => setFailedImage(image)}
            />
          ) : (
            <div className="shop-image-placeholder">
              <Icon name="image" width="32" height="32" />
              <span>Image coming soon</span>
            </div>
          )}
          {sale && (
            <span className="shop-sale-badge">
              {saving > 0 ? `−${saving}%` : "On sale"}
            </span>
          )}
          <span className="product-card-view">View Product ↗</span>
        </div>
        <div className="product-card-content">
          <p className="product-shop">
            {shopName(product) || "Independent shop"}
          </p>
          <h3>{product.name || "Untitled product"}</h3>
          <div className="product-card-bottomline">
            <span className="product-price">
              {Number.isFinite(price) && price >= 0
                ? formatPrice(price)
                : "Price unavailable"}
              {sale && <del>{formatPrice(regularPrice(product))}</del>}
            </span>
            {rating > 0 && rating <= 5 && (
              <span
                className="product-rating"
                aria-label={`${rating} out of 5 stars`}
              >
                <span aria-hidden="true">★</span> {rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </Link>
      <button
        type="button"
        className={`shop-card-cart${added ? " added" : ""}`}
        onClick={addToCart}
        disabled={unavailable}
        aria-label={
          unavailable
            ? `${product.name}: unavailable`
            : `Add ${product.name} to cart`
        }
        title={
          unavailable
            ? "Unavailable"
            : added
              ? "Added to cart. Add another"
              : "Add to cart"
        }
      >
        <Icon name={added ? "check" : "cart"} strokeWidth={added ? 3 : 1.5} />
      </button>
      <span className="shop-sr-only" role="status">
        {cartMessage}
      </span>
    </article>
  );
}

function ProductSkeletons() {
  return (
    <div className="shop-loading" role="status">
      <span className="shop-sr-only">Loading products…</span>
      <div className="product-grid" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="shop-skeleton" key={index}>
            <div className="shop-skeleton-image" />
            <div className="shop-skeleton-line short" />
            <div className="shop-skeleton-line" />
            <div className="shop-skeleton-line price" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Shop({ fullCategoryId = "", accountShell = false }) {
  const router = useRouter();
  const categoryId = String(fullCategoryId);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sort, setSort] = useState("featured");
  const [search, setSearch] = useState("");
  const [saleOnly, setSaleOnly] = useState(false);
  const [visibleProductCount, setVisibleProductCount] = useState(PAGE_SIZE);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const isFullPage = Boolean(categoryId);
  const shopHref = `/shop${accountShell ? "?accountShell=true" : ""}`;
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
    const controller = new AbortController();
    const query =
      categoryId && categoryId !== "uncategorized"
        ? `?categoryId=${encodeURIComponent(categoryId)}`
        : "";
    apiRequest(`${API_ENDPOINTS.products}${query}`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        const items = getProducts(data);
        setProducts(
          categoryId === "uncategorized"
            ? items.filter((item) => item.categoryId == null)
            : items,
        );
        setError("");
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(getErrorMessage(cause, "Cannot load the shop."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [categoryId, retryCount]);

  const categoryPath = findCategoryPath(categories, categoryId);
  const selectedName =
    categoryPath.at(-1)?.name ||
    (categoryId === "uncategorized"
      ? "More discoveries"
      : textOf(products[0]?.category)) ||
    "Collection";
  const query = search.trim().toLowerCase();
  const hasFilters = Boolean(query || saleOnly);
  const sortedProducts = products
    .filter((product) => {
      const matchesSearch =
        !query ||
        [product.name, shopName(product), textOf(product.category)].some(
          (value) =>
            String(value || "")
              .toLowerCase()
              .includes(query),
        );
      return matchesSearch && (!saleOnly || isOnSale(product));
    })
    .sort((left, right) => {
      if (sort === "price-low" || sort === "price-high") {
        const a = priceOf(left);
        const b = priceOf(right);
        if (!Number.isFinite(a)) return Number.isFinite(b) ? 1 : 0;
        if (!Number.isFinite(b)) return -1;
        return sort === "price-low" ? a - b : b - a;
      }
      if (sort === "rating")
        return Number(right.rating || 0) - Number(left.rating || 0);
      return 0;
    });
  const visibleProducts = sortedProducts.slice(0, visibleProductCount);
  const hasMoreProducts = visibleProductCount < sortedProducts.length;
  const groups = new Map();
  sortedProducts.forEach((product) => {
    const root = findCategoryPath(categories, product.categoryId)[0];
    const id = String(root?.id ?? product.categoryId ?? "uncategorized");
    const name = root?.name || textOf(product.category) || "More discoveries";
    if (!groups.has(id)) groups.set(id, { id, name, products: [] });
    groups.get(id).products.push(product);
  });

  const clearFilters = () => {
    setSearch("");
    setSaleOnly(false);
    setVisibleProductCount(PAGE_SIZE);
  };

  return (
    <main className="commerce-page shop-browse-page">
      <div className="commerce-shell">
        <nav className="shop-category-breadcrumb" aria-label="Breadcrumb">
          <Link href={accountShell ? "/profile" : "/eHome"}>Home</Link>
          <Icon name="chevron" />
          {isFullPage ? (
            <Link href={shopHref}>Shop</Link>
          ) : (
            <span aria-current="page">Shop</span>
          )}
          {isFullPage && (
            <>
              <Icon name="chevron" />
              <span aria-current="page">{selectedName}</span>
            </>
          )}
        </nav>

        <section
          className="shop-discovery"
          id="shop-collections"
          aria-label="Browse and filter products"
        >
          <div className="shop-discovery-heading">
            <div>
              <p className="commerce-eyebrow">The marketplace</p>
              <h1>
                {isFullPage ? selectedName : "Good products & great shops"}
              </h1>
            </div>
            <label className="shop-search">
              <Icon name="search" />
              <span className="shop-sr-only">
                {isFullPage
                  ? "Search this collection"
                  : "Search products and shops"}
              </span>
              <input
                type="search"
                placeholder={
                  isFullPage
                    ? "Search this collection…"
                    : "Search products or shops…"
                }
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleProductCount(PAGE_SIZE);
                }}
              />
            </label>
          </div>

          {categories.length > 0 && (
            <div className="category-navigation">
              <CategoryHierarchyPicker
                categories={categories}
                value={categoryId}
                onChange={(id) => {
                  if (id !== categoryId)
                    router.push(id ? categoryHref(id) : shopHref, {
                      scroll: false,
                    });
                }}
                mode="cascade"
              />
            </div>
          )}

          <div className="shop-toolbar">
            <div className="shop-toolbar-summary">
              <p
                className="shop-results-count"
                aria-live="polite"
                aria-atomic="true"
              >
                {isLoading ? (
                  "Finding your next favorite…"
                ) : error ? (
                  "Collection unavailable"
                ) : (
                  <>
                    <strong>{sortedProducts.length}</strong>{" "}
                    {sortedProducts.length === 1 ? "product" : "products"}
                    {hasFilters ? " found" : " to discover"}
                  </>
                )}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  className="shop-clear-filters"
                  onClick={clearFilters}
                >
                  Clear filters <Icon name="close" />
                </button>
              )}
            </div>
            <div className="shop-toolbar-actions">
              <button
                className={`shop-sale-filter${saleOnly ? " active" : ""}`}
                type="button"
                aria-pressed={saleOnly}
                onClick={() => {
                  setSaleOnly((value) => !value);
                  setVisibleProductCount(PAGE_SIZE);
                }}
              >
                <Icon name="spark" /> On sale
              </button>
              <label className="sort-control">
                <span>Sort by</span>
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setVisibleProductCount(PAGE_SIZE);
                  }}
                >
                  <option value="featured">Featured</option>
                  <option value="rating">Top rated</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>
          </div>
        </section>

        {isLoading ? (
          <ProductSkeletons />
        ) : error ? (
          <div className="empty-state shop-empty-state" role="alert">
            <span className="shop-empty-icon">
              <Icon name="bag" />
            </span>
            <h2>The collection couldn’t load</h2>
            <p>{error}</p>
            <button
              className="shop-action"
              type="button"
              onClick={() => {
                setIsLoading(true);
                setError("");
                setRetryCount((count) => count + 1);
              }}
            >
              Try again <Icon />
            </button>
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="empty-state shop-empty-state" role="status">
            <span className="shop-empty-icon">
              <Icon name={hasFilters ? "search" : "bag"} />
            </span>
            <h2>
              {hasFilters
                ? "No finds just yet"
                : "Something good is on its way"}
            </h2>
            <p>
              {hasFilters
                ? "Try a different search or clear your filters to explore more."
                : "There are no products in this collection right now. Come back soon for new discoveries."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                className="shop-action"
                onClick={clearFilters}
              >
                Clear filters <Icon />
              </button>
            ) : (
              isFullPage && (
                <Link href={shopHref} className="shop-action">
                  Explore all products <Icon />
                </Link>
              )
            )}
          </div>
        ) : isFullPage || hasFilters ? (
          <section
            aria-label={
              isFullPage ? `${selectedName} products` : "Filtered products"
            }
          >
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
                <p>
                  Showing {visibleProducts.length} of {sortedProducts.length}{" "}
                  products
                </p>
                <button
                  className="shop-show-all"
                  type="button"
                  onClick={() =>
                    setVisibleProductCount((count) => count + PAGE_SIZE)
                  }
                >
                  Discover more <span aria-hidden="true">↓</span>
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="shop-category-sections">
            {Array.from(groups.values()).map((group, index) => (
              <section
                className="shop-category-section"
                aria-labelledby={`category-${group.id}`}
                key={group.id}
              >
                <div className="shop-section-heading">
                  <div className="shop-section-title">
                    <span className="shop-section-number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="commerce-eyebrow">
                        Discover the collection
                      </p>
                      <h2 id={`category-${group.id}`}>{group.name}</h2>
                    </div>
                    <span className="shop-category-count">
                      {group.products.length}
                    </span>
                  </div>
                  <Link
                    href={categoryHref(group.id)}
                    className="shop-view-collection"
                    aria-label={`View all products in ${group.name}`}
                  >
                    View collection <Icon />
                  </Link>
                </div>
                <div className="product-grid shop-category-preview">
                  {group.products.slice(0, 8).map((product) => (
                    <ProductCard
                      product={product}
                      accountShell={accountShell}
                      key={product.id}
                    />
                  ))}
                </div>
                <div className="shop-mobile-collection">
                  <Link href={categoryHref(group.id)} className="shop-show-all">
                    Explore {group.name} <Icon />
                  </Link>
                </div>
              </section>
            ))}
          </div>
        )}

        {!isLoading && !error && products.length > 0 && (
          <div className="shop-endnote">
            <Icon name="bag" />
            <span>
              Good things come from good shops.
              <br />
              <strong>Find yours on SocialCart.</strong>
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
