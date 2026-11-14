"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import {
  buildCategoryTree,
  fetchCategoryHierarchy,
  getCategoryId,
  getErrorMessage,
  getProductImages,
  getProducts,
} from "../lib/catalog";
import { products as fallbackProducts } from "../shopData";
import "../commerce.css";
import "./eHome.css";

const fallbackCategories = [
  { id: "home", name: "Home" },
  { id: "workspace", name: "Workspace" },
  { id: "accessories", name: "Accessories" },
  { id: "wellness", name: "Wellness" },
];

function ProductTile({ product }) {
  const image = getProductImages(product)[0];
  return (
    <Link className="e-home-product" href={`/shop/product/${product.id}`}>
      {image ? (
        <img src={image} alt={product.name} loading="lazy" />
      ) : (
        <div className="e-home-product-placeholder">No image</div>
      )}
      <span>{product.name}</span>
      <strong>${product.discountPrice ?? product.price}</strong>
    </Link>
  );
}

export default function EHome() {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState(fallbackProducts.slice(0, 4));
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCategoryHierarchy(apiRequest),
      apiRequest(API_ENDPOINTS.products),
    ])
      .then(([categoryData, productData]) => {
        if (!active) return;
        setCategories(categoryData);
        const remoteProducts = getProducts(productData);
        if (remoteProducts.length) setFeaturedProducts(remoteProducts.slice(0, 4));
      })
      .catch((cause) => {
        if (active) setError(getErrorMessage(cause, "Showing our featured collection."));
      });
    return () => {
      active = false;
    };
  }, []);

  const rootCategories = useMemo(
    () => buildCategoryTree(categories).slice(0, 8),
    [categories],
  );
  const displayedCategories = rootCategories.length
    ? rootCategories
    : fallbackCategories;

  return (
    <main className="commerce-page e-home-page">
      <div className="commerce-shell">
        <section className="e-home-hero">
          <div className="e-home-hero-copy">
            <p className="commerce-eyebrow">The SocialCart shop</p>
            <h1>Find something worth bringing home.</h1>
            <p>
              Thoughtful products from independent shops and people who love
              discovering them.
            </p>
            <Link href="/shop" className="commerce-button e-home-hero-button">
              Browse everything <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="e-home-hero-art" aria-label="Featured products">
            <div className="e-home-art-card e-home-art-card-back" />
            <div className="e-home-art-card e-home-art-card-front">
              <span>Curated<br />for you</span>
            </div>
          </div>
        </section>

        <section className="e-home-section" aria-labelledby="shop-categories">
          <div className="e-home-section-heading">
            <div>
              <p className="commerce-eyebrow">Browse by mood</p>
              <h2 id="shop-categories">Shop the collection</h2>
            </div>
            <Link href="/shop">View all products →</Link>
          </div>
          <div className="e-home-category-grid">
            {displayedCategories.map((category) => (
              <Link
                className="e-home-category-card"
                href={`/shop?categoryId=${encodeURIComponent(getCategoryId(category))}`}
                key={getCategoryId(category)}
              >
                <span>{category.name}</span>
                <small>Explore collection <span aria-hidden="true">↗</span></small>
              </Link>
            ))}
          </div>
        </section>

        <section className="e-home-section e-home-featured" aria-labelledby="featured-products">
          <div className="e-home-section-heading">
            <div>
              <p className="commerce-eyebrow">A few good things</p>
              <h2 id="featured-products">Featured finds</h2>
            </div>
            {error && <span className="e-home-status">{error}</span>}
          </div>
          <div className="e-home-product-grid">
            {featuredProducts.map((product) => (
              <ProductTile key={product.id} product={product} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
