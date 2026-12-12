"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { accountHref } from "../profile/dashboardData";
import PostCard from "../social/PostCard";
import "../commerce.css";
import "../page.css";
import "../social/social.css";

const formatPrice = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value) || 0);

export default function Saved({ accountShell = false }) {
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(null);

  useEffect(() => {
    // Without a token the API answers 401, which lands in the signed-out state below.
    let active = true;
    apiRequest(API_ENDPOINTS.saved)
      .then((data) => {
        if (!active) return;
        setProducts(Array.isArray(data?.products) ? data.products : []);
        setPosts(Array.isArray(data?.posts) ? data.posts : []);
        setState("ready");
      })
      .catch((cause) => {
        if (!active) return;
        setError(cause.status === 401 ? "" : cause.message || "We couldn't load your saved items.");
        setState(cause.status === 401 ? "signed-out" : "error");
      });
    return () => { active = false; };
  }, []);

  const productHref = (id) =>
    accountShell ? accountHref(`/shop/product/${id}`) : `/shop/product/${id}`;

  const unsaveProduct = async (id) => {
    setRemoving(id);
    try {
      const data = await apiRequest(API_ENDPOINTS.savedProduct(id), { method: "POST" });
      if (!data?.saved) setProducts((current) => current.filter((item) => item.id !== id));
    } catch (cause) {
      setError(cause.message || "Could not remove this product.");
    } finally {
      setRemoving(null);
    }
  };

  // Unsaving from the post card drops it from this list
  const updatePost = (updated) =>
    setPosts((current) =>
      updated.savedByCurrentUser === false
        ? current.filter((post) => post.id !== updated.id)
        : current.map((post) => (post.id === updated.id ? updated : post)),
    );
  const deletePost = (id) => setPosts((current) => current.filter((post) => post.id !== id));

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

        <div className="social-tabs" role="tablist" aria-label="Saved items" style={{ marginBottom: "20px" }}>
          <button type="button" role="tab" aria-selected={tab === "products"} className={`social-tab ${tab === "products" ? "active" : ""}`} onClick={() => setTab("products")}>
            Products{state === "ready" ? ` (${products.length})` : ""}
          </button>
          <button type="button" role="tab" aria-selected={tab === "posts"} className={`social-tab ${tab === "posts" ? "active" : ""}`} onClick={() => setTab("posts")}>
            Posts{state === "ready" ? ` (${posts.length})` : ""}
          </button>
        </div>

        {state === "loading" && <p role="status">Loading your saved items…</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {state === "signed-out" && (
          <div className="empty-state">
            <h2>Sign in to see your saved items</h2>
            <p>Save products and posts and they will wait for you here.</p>
            <Link href="/authentication/login" className="commerce-button">Log in</Link>
          </div>
        )}

        {state === "ready" && tab === "products" && (
          products.length ? (
            <div className="product-grid">
              {products.map((product) => (
                <article className="product-card" key={product.id}>
                  <Link href={productHref(product.id)}>
                    {product.image && <img className="product-card-image" src={product.image} alt={product.name} />}
                    <div className="product-card-content">
                      <span className="product-shop">{product.shop}</span>
                      <h2>{product.name}</h2>
                      <div className="product-meta">
                        <span>{formatPrice(product.discountPrice != null && Number(product.discountPrice) < Number(product.price) ? product.discountPrice : product.price)}</span>
                        {product.status === "OUT_OF_STOCK" || Number(product.stockQuantity) <= 0
                          ? <span className="product-rating">Out of stock</span>
                          : Number(product.rating) > 0 && <span className="product-rating">★ {Number(product.rating).toFixed(1)}</span>}
                      </div>
                    </div>
                  </Link>
                  <button type="button" className="social-tab" style={{ margin: "0 12px 12px" }} onClick={() => unsaveProduct(product.id)} disabled={removing === product.id}>
                    {removing === product.id ? "Removing…" : "Remove"}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>No saved products yet</h2>
              <p>Tap the heart on any product to keep it here.</p>
              <Link href="/shop" className="commerce-button">Browse the shop</Link>
            </div>
          )
        )}

        {state === "ready" && tab === "posts" && (
          posts.length ? (
            <div className="post-list">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} onChange={updatePost} onDelete={deletePost} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>No saved posts yet</h2>
              <p>Use Save on a post in the community feed to keep it here.</p>
              <Link href="/" className="commerce-button">Go to the feed</Link>
            </div>
          )
        )}
      </div>
    </main>
  );
}

/*
GET  /api/saved                 (Bearer JWT) -> { "products": [ProductShopResponseDto], "posts": [PostResponse] }
POST /api/saved/products/{id}   (Bearer JWT) -> { "productId": 1, "saved": true }   toggle
GET  /api/saved/products/{id}   (Bearer JWT) -> { "productId": 1, "saved": false }
*/
