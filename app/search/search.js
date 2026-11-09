"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { products as fallbackProducts } from "../shopData";
import "../commerce.css";

export default function Search() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState(fallbackProducts);
  useEffect(() => {
    apiRequest(`${API_ENDPOINTS.products}?search=${encodeURIComponent(query)}`)
      .then((data) =>
        setProducts(
          Array.isArray(data) ? data : data.products || fallbackProducts,
        ),
      )
      .catch(() => {});
  }, [query]);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div>
            <p className="commerce-eyebrow">Find your next favorite</p>
            <h1>Search</h1>
          </div>
          <p>
            Look through products, shops, and categories shared on SocialCart.
          </p>
        </div>
        <div className="form-field" style={{ maxWidth: 520, marginBottom: 30 }}>
          <label htmlFor="search">What are you looking for?</label>
          <input
            id="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try ceramics, linen, or Onda"
          />
        </div>
        <div className="product-grid">
          {products.map((product) => (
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
Request: GET /api/products?search=ceramic
Response: { "products": [{ "id": "product-1", "name": "Morrow ceramic set", "shop": "Morrow House", "price": 48, "image": "https://..." }] }
*/
