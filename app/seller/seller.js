"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import { getErrorMessage, getProducts } from "../lib/catalog";
import { ItemImage } from "../orders/orderUi";
import { getMonthlyOrderSummary, readOrderList } from "../profile/dashboardData";
import { FOLLOW_CHANGE_EVENT, getShopFollowersCount, getShopUsername } from "../lib/shopFollows";
import "../commerce.css";

export default function Seller() {
  const [dashboard, setDashboard] = useState({});
  const [dashboardError, setDashboardError] = useState("");
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [followers, setFollowers] = useState(null);
  const [followersError, setFollowersError] = useState("");
  const [followersAttempt, setFollowersAttempt] = useState(0);
  const [products, setProducts] = useState([]);
  const [productsError, setProductsError] = useState("");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.sellerDashboard)
      .then((data) => setDashboard(data?.dashboard || data || {}))
      .catch((cause) => setDashboardError(getErrorMessage(cause, "Could not load dashboard analytics.")));
    apiRequest(API_ENDPOINTS.sellerOrders)
      .then((data) => {
        setOrders(readOrderList(data));
        setOrdersError("");
      })
      .catch((cause) => setOrdersError(getErrorMessage(cause, "Could not load this month's orders.")));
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
        const username = getShopUsername(shop);
        if (!username) throw new Error("Your shop username is unavailable.");
        const result = await getShopFollowersCount(username);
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
  const monthly = getMonthlyOrderSummary(orders);
  const sales = dashboard.sales ?? dashboard.totalSales ?? dashboard.revenue;
  const totalOrders = dashboard.orders ?? dashboard.totalOrders;
  const totalRevenueFromOrders = orders.reduce((sum, order) => {
    const status = String(order.status || "").toUpperCase();
    if (["CANCELLED", "CANCELED", "FAILED", "RETURNED", "REFUNDED"].includes(status)) return sum;
    const amount = order.total ?? order.sellerTotal ?? order.subtotal ?? order.amount;
    return amount != null && amount !== "" && Number.isFinite(Number(amount))
      ? sum + Number(amount)
      : sum;
  }, 0);
  const totalRevenue = sales ?? (ordersError ? null : totalRevenueFromOrders);
  const displayedTotalOrders = totalOrders ?? (ordersError ? null : orders.length);
  const formatNumber = (value) => value != null && value !== "" && Number.isFinite(Number(value))
    ? Number(value).toLocaleString("en-US")
    : "—";
  const formatMoney = (value) => value != null && value !== "" && Number.isFinite(Number(value))
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value))
    : "—";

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
        <div className="simple-grid seller-analytics">
          <div className="stat-card">
            <span>Total revenue</span>
            <strong>{formatMoney(totalRevenue)}</strong>
          </div>
          <div className="stat-card">
            <span>Total orders</span>
            <strong>{ordersError ? "—" : formatNumber(displayedTotalOrders)}</strong>
          </div>
          <div className="stat-card">
            <span>This month orders</span>
            <strong>{ordersError ? "—" : formatNumber(monthly.count)}</strong>
            {ordersError && <p className="form-error" role="alert">{ordersError}</p>}
          </div>
          <div className="stat-card">
            <span>This month revenue</span>
            <strong>{ordersError ? "—" : formatMoney(monthly.revenue)}</strong>
          </div>
          <div className="stat-card">
            <span>Followers</span>
            <strong>{followers ?? "—"}</strong>
            {followersError && <p className="form-error" role="alert">{followersError} <button type="button" onClick={() => setFollowersAttempt((value) => value + 1)}>Retry</button></p>}
          </div>
        </div>
        <div className="dashboard-card" style={{ marginTop: 22 }}>
          <h2>Shop activity</h2>
          {dashboardError ? (
            <p className="form-error" role="alert">{dashboardError}</p>
          ) : (
            <p>{dashboard.message || `Your shop has ${formatNumber(totalOrders)} total orders.`}</p>
          )}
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
