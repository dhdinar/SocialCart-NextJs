"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { products as fallbackProducts } from "../shopData";
import { accountHref } from "../profile/dashboardData";
import "../commerce.css";

export default function Saved({ accountShell = false }) {
  const [products, setProducts] = useState(fallbackProducts.slice(0, 3));
  useEffect(() => {
    apiRequest(API_ENDPOINTS.saved)
      .then((data) =>
        setProducts(
          Array.isArray(data)
            ? data
            : data.products || fallbackProducts.slice(0, 3),
        ),
      )
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page account-saved-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div>
            <p className="commerce-eyebrow">Keep for later</p>
            <h1>Saved</h1>
          </div>
          <p>Products and posts you want to come back to.</p>
        </div>
        <div className="social-tabs" style={{ marginBottom: "20px" }}>
          <Link href="/saved" className="social-tab active">Products</Link>
          <Link href="/social/my-posts" className="social-tab">My posts</Link>
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <Link href={accountShell ? accountHref(`/shop/product/${product.id}`) : `/shop/product/${product.id}`}>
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
                    <span className="product-rating">Saved</span>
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
Request: GET /api/saved (Authorization: Bearer <jwt>)
Response: { "products": [{ "id": "product-1", "name": "Morrow ceramic set", "shop": "Morrow House", "price": 48, "image": "https://..." }] }
*/
