"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getErrorMessage, getProducts } from "../lib/catalog";
import { ItemImage } from "../orders/orderUi";
import { FOLLOW_CHANGE_EVENT, getShopFollowersCount } from "../lib/shopFollows";
import "../commerce.css";

const fallback = {
  sales: 1248,
  orders: 32,
  message: "Your community is responding well to the ceramic set.",
};

export default function Seller() {
  const [dashboard, setDashboard] = useState(fallback);
  const [followers, setFollowers] = useState(null);
  const [followersError, setFollowersError] = useState("");
  const [followersAttempt, setFollowersAttempt] = useState(0);
  const [products, setProducts] = useState([]);
  const [productsError, setProductsError] = useState("");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.sellerDashboard)
      .then((data) => setDashboard({ ...fallback, ...data }))
      .catch(() => {});
    apiRequest(API_ENDPOINTS.products)
      .then((data) => {
        setProducts(getProducts(data));
        setProductsError("");
      })
      .catch((cause) => setProductsError(getErrorMessage(cause, "Could not load your products.")))
      .finally(() => setIsLoadingProducts(false));
  }, []);
  useEffect(() => {
    let active = true;
    let requestId = 0;
    const load = async () => {
      const id = ++requestId;
      try {
        const data = await apiRequest(API_ENDPOINTS.shops);
        const shop = data.shop || data;
        if (!shop.username) throw new Error("Your shop username is unavailable.");
        const result = await getShopFollowersCount(shop.username);
        if (active && id === requestId) { setFollowers(result.followersCount); setFollowersError(""); }
      } catch (error) {
        if (active && id === requestId) { setFollowers(null); setFollowersError(error.message); }
      }
    };
    void load();
    window.addEventListener(FOLLOW_CHANGE_EVENT, load);
    return () => { active = false; window.removeEventListener(FOLLOW_CHANGE_EVENT, load); };
  }, [followersAttempt]);
  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      await apiRequest(`${API_ENDPOINTS.productCreate}/${product.id}`, { method: "DELETE" });
      setProducts((current) => current.filter((item) => item.id !== product.id));
    } catch (cause) {
      setProductsError(getErrorMessage(cause, "Could not delete product."));
    }
  };
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>
            <p className="commerce-eyebrow">Seller space</p>
            <h1>Your shop</h1>
          </div>
          <Link href="/authentication/shop/product" className="commerce-button">
            + Add product
          </Link>
        </div>
        <div className="simple-grid">
          <div className="stat-card">
            <span>This month</span>
            <strong>${dashboard.sales}</strong>
          </div>
          <div className="stat-card">
            <span>Orders</span>
            <strong>{dashboard.orders}</strong>
          </div>
          <div className="stat-card">
            <span>Followers</span>
            <strong>{followers ?? "—"}</strong>
            {followersError && <p className="form-error" role="alert">{followersError} <button type="button" onClick={() => setFollowersAttempt((value) => value + 1)}>Retry</button></p>}
          </div>
        </div>
        <div className="dashboard-card" style={{ marginTop: 22 }}>
          <h2>Shop activity</h2>
          <p>{dashboard.message}</p>
          <Link href="/" className="commerce-button light">
            Create a shop post
          </Link>
        </div>
        <div className="dashboard-card" style={{ marginTop: 22 }}>
          <div className="section-heading">
            <h2>Your products</h2>
            <Link href="/authentication/shop/product" className="commerce-button">Add product</Link>
          </div>
          {productsError && <p className="form-error" role="alert">{productsError}</p>}
          {isLoadingProducts ? <p>Loading products...</p> : products.length === 0 ? <p>No products yet.</p> : (
            <div className="seller-product-list">
              {products.map((product) => (
                <div className="seller-product-row" key={product.id}>
                  <ItemImage item={product} />
                  <div className="seller-product-info"><strong>{product.name}</strong><span>{product.stockQuantity ?? 0} in stock · ${product.discountPrice ?? product.price}</span></div>
                  <div className="seller-product-actions">
                    <Link href={`/authentication/shop/product?id=${product.id}`} className="commerce-button light">Edit</Link>
                    <button type="button" className="commerce-button danger-button" onClick={() => deleteProduct(product)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/*
Request: GET /api/seller/dashboard (Authorization: Bearer <jwt>)
Response: { "sales": 1248, "orders": 32, "followers": 486, "message": "..." }
*/
