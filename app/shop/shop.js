"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import "../commerce.css";

const PRODUCTS_CACHE_TIME = 5 * 60 * 1000;
let cachedProducts = null;
let cachedProductsAt = 0;
let productsRequest = null;

function getProducts(data) {
  return Array.isArray(data)
    ? data
    : Array.isArray(data?.products)
      ? data.products
      : [];
}

function fetchProducts() {
  if (!productsRequest) {
    productsRequest = apiRequest(API_ENDPOINTS.products)
      .then((data) => {
        const nextProducts = getProducts(data);
        cachedProducts = nextProducts;
        cachedProductsAt = Date.now();
        return nextProducts;
      })
      .finally(() => {
        productsRequest = null;
      });
  }

  return productsRequest;
}

export default function Shop() {
  const [products, setProducts] = useState(cachedProducts || []);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(cachedProducts === null);
  const [category, setCategory] = useState("All");

  useEffect(() => {
    let isMounted = true;
    const hasFreshCache =
      cachedProducts !== null &&
      Date.now() - cachedProductsAt < PRODUCTS_CACHE_TIME;

    if (hasFreshCache) {
      return () => {
        isMounted = false;
      };
    }

    fetchProducts()
      .then((nextProducts) => {
        if (isMounted) {
          setProducts(nextProducts);
          setError("");
        }
      })
      .catch((cause) => {
        if (isMounted && cachedProducts === null) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Cannot connect to the API server.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const categories = [
    "All",
    ...new Set(products.map((product) => product.category)),
  ];
  const visibleProducts =
    category === "All"
      ? products
      : products.filter((product) => product.category === category);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">The SocialCart shop</p>
            <h1>
              Good products & great shops
            </h1>
          </div>
        </div>
        <div className="category-row">
          {categories.map((item) => (
            <button
              type="button"
              className={
                category === item ? "category-button active" : "category-button"
              }
              onClick={() => setCategory(item)}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
        {isLoading ? (
          <div className="empty-state" role="status">
            <p>Loading products...</p>
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <h2>Unable to load products</h2>
            <p>{error}</p>
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="empty-state" role="status">
            <h2>No products available</h2>
            <p>There are no products available right now.</p>
          </div>
        ) : (
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <Link href={`/shop/product/${product.id}`}>
                  <img
                    className="product-card-image"
                    src={product.image}
                    alt={product.name}
                  />
                  <div className="product-card-content">
                    <span className="product-shop">{product.shop}</span>
                    <h2>{product.name}</h2>
                    <div className="product-meta">
                      <span>${product.price}</span>
                      <span className="product-rating">★ {product.rating}</span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

/*
Request: GET /api/products?category=Home
Response: { "products": [{ "id": "product-1", "name": "Morrow ceramic set", "shop": "Morrow House", "category": "Home", "price": 48, "image": "https://...", "rating": 4.9 }] }
*/
