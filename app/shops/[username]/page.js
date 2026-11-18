
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api";
import useShopFollow from "../../lib/useShopFollow";
import ShopFollowers from "./ShopFollowers";
import ShopPosts from "./ShopPosts";
import { ProductCard } from "../../shop/shop";
import "../../page.css";
import "../../social/social.css";
import "./shop-profile.css";

const PAGE_SIZE = 12;

export default function ShopProfile() {
  const { username } = useParams();

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productLoading, setProductLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sort, setSort] = useState("newest");
  const [search, setSearch] = useState("");
  const follow = useShopFollow(username, { publicCount: true });
  const [activeTab, setActiveTab] = useState("products");

  // Fetch Shop Profile
  useEffect(() => {
    if (!username) return;

    let active = true;

    async function fetchShop() {
      setLoading(true);
      setError("");
      setShop(null);

      try {
        const data = await apiRequest(
          `/api/shops/${encodeURIComponent(username)}`
        );

        if (active) {
          setShop(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Shop not found");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchShop();

    return () => {
      active = false;
    };
  }, [username]);

  // Fetch Shop Products
  useEffect(() => {
    if (!username) return;

    let active = true;

    async function fetchProducts() {
      setProductLoading(true);

      try {
        const params = new URLSearchParams({
          page: String(page),
          size: String(PAGE_SIZE),
          sort: sort,
        });

        const data = await apiRequest(
          `/api/shops/${encodeURIComponent(username)}/products?${params}`
        );

        if (active) {
          const nextProducts = Array.isArray(data)
            ? data
            : data.content || data.products || [];
          setProducts((current) => (page === 0 ? nextProducts : [...current, ...nextProducts]));
          setTotalPages(Array.isArray(data) ? 0 : data.totalPages || 0);
        }
      } catch (err) {
        if (active) {
          if (page === 0) setProducts([]);
          console.error("Product fetch failed:", err);
        }
      } finally {
        if (active) {
          setProductLoading(false);
        }
      }
    }

    fetchProducts();

    return () => {
      active = false;
    };
  }, [username, page, sort]);

  // Search Products On Current Page
  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return products;

    return products.filter((product) =>
      product.name?.toLowerCase().includes(keyword)
    );
  }, [products, search]);

  // Format Price
  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      maximumFractionDigits: 0,
    }).format(Number(price || 0));
  };

  // Loading State
  if (loading) {
    return (
      <main className="shop-state">
        <div className="shop-spinner"></div>
        <p>Loading shop profile...</p>
      </main>
    );
  }

  // Shop Not Found
  if (!shop) {
    return (
      <main className="shop-state">
        <h2>Shop Not Found</h2>
        <p>{error || "This shop does not exist."}</p>

        <Link href="/shop">
          Back to Shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="public-shop">
      <div className="shop-container">

        {/* Shop Cover */}
        <div className="shop-cover">
          {shop.coverUrl ? (
            <img
              src={shop.coverUrl}
              alt={`${shop.shopname} cover`}
            />
          ) : (
            <div className="shop-cover-fallback"></div>
          )}
        </div>

        {/* Shop Information */}
        <section className="shop-info-card">

          <div className="shop-info-top">

            {/* Shop Logo */}
            <div className="shop-logo">
              {shop.logoUrl ? (
                <img
                  src={shop.logoUrl}
                  alt={shop.shopname}
                />
              ) : (
                <span>
                  {shop.shopname?.charAt(0)?.toUpperCase()}
                </span>
              )}
            </div>

            {/* Shop Name and Location */}
            <div className="shop-identity">

              <div className="shop-title-row">
                <h1>{shop.shopname}</h1>

                {shop.verified && (
                  <span
                    className="shop-verified"
                    title="Verified Shop"
                  >
                    ✓
                  </span>
                )}

                <button
                  type="button"
                  className={`shop-follow-btn ${
                    follow.following ? "shop-outline-btn" : "shop-primary-btn"
                  }`}
                  onClick={follow.toggle}
                  aria-pressed={follow.following}
                  disabled={follow.busy}
                >
                  {follow.status === "updating" ? "Updating..." : follow.status === "error" ? "Retry" : follow.following ? "Following" : "Follow"}
                </button>
              </div>

              <p className="shop-handle">
                @{shop.username}
              </p>

              <p className="shop-location">
                📍 {[shop.city, shop.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>

            </div>

            {/* Shop Actions */}
            <div className="shop-actions">
              {shop.website && (
                <a
                  href={shop.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shop-outline-btn"
                >
                  Visit Website ↗
                </a>
              )}

              {shop.phone && (
                <a
                  href={`tel:${shop.phone}`}
                  className="shop-primary-btn"
                >
                  Contact Shop
                </a>
              )}

            </div>
          </div>

          {follow.error && <p className="shop-follow-error" role="alert">{follow.error} {!follow.authenticated && <Link href="/authentication/login">Log in</Link>}</p>}

          {/* Shop Description */}
          {shop.description && (
            <p className="shop-description">
              {shop.description}
            </p>
          )}

          {/* Shop Statistics */}
          <div className="shop-meta">
            <div className="shop-stat">
              <strong>{follow.followersCount == null ? "—" : follow.followersCount.toLocaleString("en-US")}</strong>
              <span>Followers</span>
            </div>

            <div className="shop-stat">
              <strong>
                {shop.totalProducts || 0}
              </strong>
              <span>Products</span>
            </div>

            <div className="shop-stat">
              <strong>
                {shop.verified ? "Verified" : "Active"}
              </strong>
              <span>Shop Status</span>
            </div>

            <div className="shop-stat">
              <strong>
                {shop.city || "Online"}
              </strong>
              <span>Location</span>
            </div>

          </div>

        </section>

        <div className="shop-tabs" role="tablist" aria-label="Shop content">
          <button type="button" className={activeTab === "products" ? "active" : ""} onClick={() => setActiveTab("products")}>Products</button>
          <button type="button" className={activeTab === "posts" ? "active" : ""} onClick={() => setActiveTab("posts")}>Posts</button>
          <button type="button" className={activeTab === "followers" ? "active" : ""} onClick={() => setActiveTab("followers")}>Followers</button>
        </div>

        {/* Shop Products */}
        {activeTab === "followers" ? (
          <ShopFollowers key={username} username={username} />
        ) : activeTab === "posts" ? (
          <section className="shop-products-section">
            <div className="shop-products-header"><div><span className="shop-eyebrow">FROM THE SHOP</span><h2>Shop Posts</h2><p>Stories and product discoveries from {shop.shopname}</p></div></div>
            <ShopPosts key={username} username={username} />
          </section>
        ) : <section className="shop-products-section">

          <div className="shop-products-header">

            <div>
              <span className="shop-eyebrow">
                THE COLLECTION
              </span>

              <h2>Shop Products</h2>

              <p>
                Explore products from {shop.shopname}
              </p>
            </div>

            {/* Product Filters */}
            <div className="shop-filters">

              <input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
              >
                <option value="newest">
                  Newest
                </option>

                <option value="price_asc">
                  Price: Low to High
                </option>

                <option value="price_desc">
                  Price: High to Low
                </option>

                <option value="name">
                  Name: A-Z
                </option>
              </select>

            </div>
          </div>

          {/* Product Loading */}
          {productLoading && products.length === 0 ? (
            <div className="shop-products-loading">
              Loading products...
            </div>
          ) : !productLoading && filteredProducts.length === 0 ? (

            <div className="shop-empty">
              <h3>No Products Found</h3>
              <p>
                No matching products are available.
              </p>
            </div>

          ) : (

            <div className="shop-browse-page shop-profile-product-cards">
              <div className="shop-product-grid">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={{
                      ...product,
                      image: product.image || product.imageUrl,
                      shop: product.shop || shop.shopname,
                    }}
                    formatPrice={formatPrice}
                  />
                ))}
              </div>
            </div>

          )}

          {page + 1 < totalPages && (
            <div className="shop-pagination">
              <button
                type="button"
                disabled={productLoading}
                onClick={() => setPage((current) => current + 1)}
              >
                {productLoading ? "Loading..." : "Show More"}
              </button>
            </div>
          )}

        </section>}

      </div>
    </main>
  );
}
