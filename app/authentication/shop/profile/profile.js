"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../../lib/api";
import "../../../commerce.css";

export default function SellerProfile() {
  const [shop, setShop] = useState(null);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.shops)
      .then((data) => setShop(data.shop || data))
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <p className="commerce-eyebrow">Seller profile</p>
        <h1>{shop?.shopname || "Your shop profile"}</h1>
        <p className="intro-copy">
          {shop?.description ||
            "Complete your shop profile so customers know who is behind the products."}
        </p>
        <Link href="/seller" className="commerce-button">
          Open seller dashboard
        </Link>
      </div>
    </main>
  );
}

/*
Request: GET /api/shops/me (Authorization: Bearer <jwt>)
Response: { "shopname": "Morrow House", "description": "Handmade home objects", "ownerId": "user-1" }
*/
