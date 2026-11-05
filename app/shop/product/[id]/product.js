"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../../lib/api";
import { findProduct, getStoredCart, saveCart } from "../../../shopData";
import "../../../commerce.css";

export default function Product() {
  const { id } = useParams();
  const [remoteProduct, setRemoteProduct] = useState(null);
  const [resolvedId, setResolvedId] = useState(null);
  const [review, setReview] = useState({ rating: 5, comment: "" });
  const [reviewMessage, setReviewMessage] = useState("");
  const localProduct = id ? findProduct(id) : undefined;
  const product =
    remoteProduct && String(remoteProduct.id) === String(id)
      ? remoteProduct
      : localProduct;
  const isLoading = Boolean(id) && !localProduct && resolvedId !== id;

  useEffect(() => {
    let isMounted = true;

    if (!id) {
      return () => {
        isMounted = false;
      };
    }

    apiRequest(`${API_ENDPOINTS.products}/${id}`)
      .then((nextProduct) => {
        if (isMounted) {
          setRemoteProduct(nextProduct);
          setResolvedId(id);
        }
      })
      .catch(() => {
        if (isMounted) {
          setResolvedId(id);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id]);
  if (isLoading)
    return (
      <main className="commerce-page">
        <div className="commerce-shell empty-state" role="status">
          <p>Loading product...</p>
        </div>
      </main>
    );
  if (!product)
    return (
      <main className="commerce-page">
        <div className="commerce-shell empty-state">
          <h2>Product not found</h2>
          <Link href="/shop" className="commerce-button">
            Back to shop
          </Link>
        </div>
      </main>
    );
  const productImages = product.images?.length
    ? product.images
    : product.imageUrls?.length
      ? product.imageUrls
      : Array.isArray(product.image)
        ? product.image
        : product.image
          ? [product.image]
          : [];
  const addToCart = () => {
    const cart = getStoredCart();
    const existing = cart.find((item) => item.id === product.id);
    if (existing) existing.quantity += 1;
    else cart.push({ ...product, quantity: 1 });
    saveCart(cart);
  };
  const submitReview = async (event) => {
    event.preventDefault();
    try {
      await apiRequest(API_ENDPOINTS.reviews, {
        method: "POST",
        body: JSON.stringify({ productId: product.id, ...review }),
      });
      setReviewMessage("Review posted. Thanks for sharing your experience.");
      setReview({ rating: 5, comment: "" });
    } catch (error) {
      setReviewMessage(
        error.message || "You must be signed in to review this product.",
      );
    }
  };
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="detail-layout">
          <div className="detail-gallery">
            {productImages.map((image, index) => (
              <img
                className="detail-image"
                src={image}
                alt={`${product.name} ${index + 1}`}
                key={image}
              />
            ))}
          </div>
          <div className="detail-copy">
            <p className="commerce-eyebrow">{product.shop}</p>
            <h1>{product.name}</h1>
            <span className="detail-review">
              ★ {product.rating} · {product.reviews} community reviews
            </span>
            <p>{product.description}</p>
            <div className="detail-price">${product.price}</div>
            <div className="detail-actions">
              <button
                type="button"
                className="commerce-button"
                onClick={addToCart}
              >
                Add to cart
              </button>
              <Link href="/cart" className="commerce-button light">
                View cart
              </Link>
            </div>
            <div className="info-line">
              <span>Small-batch shop</span>
              <span>Ships in 2-4 days</span>
            </div>
          </div>
        </div>
        <form
          className="form-panel"
          onSubmit={submitReview}
          style={{ marginTop: 42 }}
        >
          <h2>Share your review</h2>
          {reviewMessage && <p className="intro-copy">{reviewMessage}</p>}
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="rating">Rating</label>
              <select
                id="rating"
                value={review.rating}
                onChange={(event) =>
                  setReview((current) => ({
                    ...current,
                    rating: Number(event.target.value),
                  }))
                }
              >
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
            </div>
            <div className="form-field wide">
              <label htmlFor="comment">Your review</label>
              <textarea
                id="comment"
                value={review.comment}
                onChange={(event) =>
                  setReview((current) => ({
                    ...current,
                    comment: event.target.value,
                  }))
                }
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="commerce-button"
            style={{ marginTop: 18 }}
          >
            Post review
          </button>
        </form>
      </div>
    </main>
  );
}

/*
Request: GET /api/products/{id} (Authorization: Bearer <jwt>)
Response: { "id": "product-1", "name": "Morrow ceramic set", "shop": "Morrow House", "price": 48, "rating": 4.9, "reviews": 32, "description": "...", "images": ["/uploads/product-1-1.jpg", "/uploads/product-1-2.jpg"] }
Review request: POST /api/reviews (Authorization: Bearer <jwt>)
{ "productId": "product-1", "rating": 5, "comment": "Beautiful and useful." }
Review response: { "id": "review-1", "message": "Review created" }
*/
