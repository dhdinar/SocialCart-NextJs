"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { products as fallbackProducts } from "../shopData";
import "../commerce.css";

export default function Shop() {
  const [products, setProducts] = useState(fallbackProducts);
  const [category, setCategory] = useState("All");
  useEffect(() => {
    apiRequest(API_ENDPOINTS.products)
      .then((data) =>
        setProducts(
          Array.isArray(data) ? data : data.products || fallbackProducts,
        ),
      )
      .catch(() => {});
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
              Good products,
              <br />
              good people.
            </h1>
          </div>
          <p>
            Browse products shared by independent shops and the community around
            them.
          </p>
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
      </div>
    </main>
  );
}

/*
Request: GET /api/products?category=Home
Response: { "products": [{ "id": "product-1", "name": "Morrow ceramic set", "shop": "Morrow House", "category": "Home", "price": 48, "image": "https://...", "rating": 4.9 }] }
*/
