"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../../../lib/api";
import {
  formatCategoryPath,
  fetchCategoryHierarchy,
  getErrorMessage,
  getProductImage,
  getProductImages,
} from "../../../lib/catalog";
import { getStoredCart, saveCart } from "../../../shopData";
import { accountHref } from "../../../profile/dashboardData";
import "../../../commerce.css";
import "./product.css";

function Icon({ name, ...props }) {
  const paths = {
    bag: <><path d="M5 7h14l1 13H4L5 7Z" /><path d="M8 7V6a4 4 0 0 1 8 0v1" /></>,
    arrow: <><path d="m9 5 7 7-7 7" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8" cy="8" r="1" /><path d="m3 17 6-6 4 4 3-3 5 5" /></>,
    shop: <><path d="M3 10h18l-2-7H5l-2 7ZM5 10v11h14V10" /><path d="M9 21v-7h6v7" /></>,
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}

const formatPrice = (value) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value) || 0);

function getShopUsername(product) {
  const shop = product?.shop;
  return (
    product?.username ||
    product?.shopUsername ||
    product?.shop?.shopUsername ||
    product?.shop?.username ||
    product?.shop?.userName ||
    product?.shop?.user?.username ||
    product?.shop?.user?.userName ||
    product?.shop?.owner?.username ||
    product?.shop?.owner?.userName ||
    product?.shopHandle ||
    product?.sellerUsername ||
    product?.ownerUsername ||
    product?.shopOwnerUsername ||
    product?.seller?.username ||
    product?.seller?.user?.username ||
    product?.owner?.username ||
    product?.shopUser?.username ||
    (typeof shop === "object" ? shop.username || shop.handle : "") ||
    ""
  );
}

function getUsername(shop) {
  return (
    shop?.username ||
    shop?.handle ||
    shop?.userName ||
    shop?.owner?.username ||
    shop?.user?.username ||
    shop?.seller?.username ||
    ""
  );
}

function getShopName(product) {
  return typeof product?.shop === "object"
    ? product.shop.name || product.shop.shopname || product.shop.shopName
    : product?.shopName || product?.shopname || product?.shop;
}

function getShopRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.shops)) return data.shops;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  return data && typeof data === "object" ? [data] : [];
}

export default function Product({ accountShell = false }) {
  const { id } = useParams();
  const shopHref = accountShell ? accountHref("/shop") : "/shop";
  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [review, setReview] = useState({ rating: 5, comment: "" });
  const [reviewMessage, setReviewMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState("");
  const [shopUsername, setShopUsername] = useState("");
  // Each value remembers the product it belongs to, so navigating to another product starts clean.
  const [savedState, setSavedState] = useState({ id: null, saved: false, message: "" });
  const [saveBusy, setSaveBusy] = useState(false);
  const [similarState, setSimilarState] = useState({ id: null, products: [] });
  const saved = savedState.id === id && savedState.saved;
  const saveMessage = savedState.id === id ? savedState.message : "";
  const similar = similarState.id === id ? similarState.products : [];

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    apiRequest(`${API_ENDPOINTS.similarProducts(id)}?limit=6`)
      .then((data) => { if (active) setSimilarState({ id, products: Array.isArray(data?.products) ? data.products : [] }); })
      .catch(() => {});
    if (getToken()) {
      apiRequest(API_ENDPOINTS.savedProduct(id))
        .then((data) => { if (active) setSavedState({ id, saved: Boolean(data?.saved), message: "" }); })
        .catch(() => {});
    }
    return () => { active = false; };
  }, [id]);

  const toggleSaved = async () => {
    if (!getToken()) {
      setSavedState({ id, saved: false, message: "Sign in to save products for later." });
      return;
    }
    setSaveBusy(true);
    try {
      const data = await apiRequest(API_ENDPOINTS.savedProduct(id), { method: "POST" });
      const nowSaved = Boolean(data?.saved);
      setSavedState({ id, saved: nowSaved, message: nowSaved ? "Saved. Find it any time under Saved." : "Removed from your saved items." });
    } catch (cause) {
      setSavedState((current) => ({ id, saved: current.id === id && current.saved, message: getErrorMessage(cause, "Could not update your saved items.") }));
    } finally {
      setSaveBusy(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (!id) return () => { isMounted = false; };

    Promise.all([
      apiRequest(`${API_ENDPOINTS.productDetails}/${id}`),
      fetchCategoryHierarchy(apiRequest).catch(() => []),
      apiRequest(API_ENDPOINTS.shops).catch(() => []),
    ])
      .then(([nextProduct, nextCategories, shopsData]) => {
        if (!isMounted) return;
        const nextProductValue = nextProduct?.product || nextProduct;
        const shopName = getShopName(nextProductValue);
        const shops = getShopRecords(shopsData);
        const productShop = nextProductValue?.shop;
        const productShopId =
          nextProductValue?.shopId ||
          nextProductValue?.shopID ||
          (typeof productShop === "object" ? productShop.id : "");
        const matchingShop = shops.find(
          (shop) =>
            (productShopId && String(shop.id) === String(productShopId)) ||
            (shopName &&
              [shop.shopname, shop.shopName, shop.name]
              .filter(Boolean)
              .some(
                (name) =>
                  String(name).toLowerCase() === String(shopName).toLowerCase(),
              )),
        );
        setProduct(nextProductValue);
        setShopUsername(
          getShopUsername(nextProductValue) ||
            getUsername(matchingShop) ||
            "",
        );
        setCategories(nextCategories);
        setQuantity(1);
        setCartMessage("");
        setReviewMessage("");
        setState("ready");
      })
      .catch((cause) => {
        if (!isMounted) return;
        setState(cause?.status === 404 ? "not-found" : "error");
        setError(getErrorMessage(cause, "Unable to load this product."));
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (state === "loading") {
    return <main className="commerce-page product-detail-page"><div className="commerce-shell product-loading" role="status" aria-label="Loading product"><div className="product-skeleton product-skeleton-image" /><div><div className="product-skeleton product-skeleton-line" /><div className="product-skeleton product-skeleton-title" /><div className="product-skeleton product-skeleton-line" /><p>Finding your next favorite...</p></div></div></main>;
  }
  if (state === "error") {
    return <main className="commerce-page"><div className="commerce-shell empty-state" role="alert"><h2>Unable to load product</h2><p>{error}</p><Link href={shopHref} className="commerce-button">Back to shop</Link></div></main>;
  }
  if (state === "not-found" || !product) {
    return <main className="commerce-page"><div className="commerce-shell empty-state"><h2>Product not found</h2><Link href={shopHref} className="commerce-button">Back to shop</Link></div></main>;
  }

  const productImages = getProductImages(product);
  const shopName = getShopName(product);
  const hasDiscount = product.discountPrice != null && Number(product.discountPrice) < Number(product.price);
  const stockQuantity = Number(product.stockQuantity || 0);
  const categoryPath = formatCategoryPath(product, categories);
  const reviewCount = product.reviewCount ?? (Array.isArray(product.reviews) ? product.reviews.length : product.reviews) ?? 0;
  const discountPercent = hasDiscount ? Math.round((1 - Number(product.discountPrice) / Number(product.price)) * 100) : 0;
  const addToCart = () => {
    const cart = getStoredCart();
    const existing = cart.find((item) => item.id === product.id);
    const currentQuantity = Number(existing?.quantity || 0);
    if (currentQuantity + quantity > stockQuantity) {
      setCartMessage(`Only ${stockQuantity} available. You already have ${currentQuantity} in your cart.`);
      return;
    }
    if (existing) existing.quantity = currentQuantity + quantity;
    else cart.push({ ...product, image: getProductImage(product), quantity });
    try {
      saveCart(cart);
      setCartMessage(`${quantity} ${quantity === 1 ? "item" : "items"} added to your cart.`);
    } catch {
      setCartMessage("Your cart could not be saved. Please try again.");
    }
  };
  const submitReview = async (event) => {
    event.preventDefault();
    setReviewMessage("");
    setIsSubmitting(true);
    try {
      await apiRequest(API_ENDPOINTS.reviews, {
        method: "POST",
        body: JSON.stringify({ productId: product.id, ...review }),
      });
      setReviewMessage("Review posted. Thanks for sharing your experience.");
      setReview({ rating: 5, comment: "" });
    } catch (cause) {
      setReviewMessage(getErrorMessage(cause, "You must be signed in to review this product."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="commerce-page product-detail-page">
      <div className="commerce-shell">
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link href={shopHref}>Shop</Link><Icon name="arrow" width="12" height="12" />
          {categoryPath && <><span>{categoryPath}</span><Icon name="arrow" width="12" height="12" /></>}
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="pd-layout">
          <section className="pd-gallery" aria-label="Product images">
            <div className="pd-image-grid">
              {productImages.length ? Array.from({ length: Math.min(2, productImages.length) }, (_, column) => (
                <div className="pd-image-column" key={column}>
                  {productImages.map((image, index) => index % 2 === column && (
                    <div className="pd-main-image" key={`${image}-${index}`}>
                      {hasDiscount && index === 0 && <span className="pd-sale-badge">Save {discountPercent}%</span>}
                      <img src={image} alt={`${product.name}, view ${index + 1}`} loading={index > 1 ? "lazy" : "eager"} />
                    </div>
                  ))}
                </div>
              )) : <div className="pd-main-image"><div className="pd-image-placeholder"><Icon name="image" width="48" height="48" /><span>No image available</span></div></div>}
            </div>
            <Link className="pd-back-link" href={shopHref}>← Continue exploring the shop</Link>
          </section>

          <section className="pd-copy" aria-labelledby="product-title">
            <div className="pd-topline"><span className="commerce-eyebrow">A little discovery. A new favorite.</span><span className={`pd-stock ${stockQuantity > 0 ? "" : "unavailable"}`}><span />{stockQuantity > 0 ? "In stock" : "Out of stock"}</span></div>
            <h1 id="product-title">{product.name}</h1>
            {shopName && <p className="pd-seller-byline">From{" "}
              <Link
                href={`/shops/${encodeURIComponent(shopUsername || "unknown")}`}
                aria-disabled={!shopUsername}
                onClick={(event) => {
                  if (!shopUsername) event.preventDefault();
                }}
              >
                <strong>{shopName}</strong>
              </Link>
            </p>}
            <a className="pd-rating" href="#product-reviews"><span className="pd-stars" aria-hidden="true">★</span><strong>{product.rating ?? "New"}</strong><span className="pd-rating-divider" /><span>{reviewCount} {Number(reviewCount) === 1 ? "review" : "reviews"}</span></a>

            <div className="pd-price-block"><div className="pd-price">{formatPrice(hasDiscount ? product.discountPrice : product.price)}{hasDiscount && <del>{formatPrice(product.price)}</del>}</div>{hasDiscount && <p>You save {formatPrice(Number(product.price) - Number(product.discountPrice))}</p>}</div>
            <p className="pd-description">{product.description || "Discover something you’ll love from the SocialCart community."}</p>

            <div className="pd-purchase">
              <div className="pd-quantity-heading"><label htmlFor="product-quantity">Quantity</label><span>{stockQuantity > 0 ? `${stockQuantity} available` : "Currently unavailable"}</span></div>
              <div className="pd-buy-row">
                <div className="pd-quantity"><button type="button" aria-label="Decrease quantity" onClick={() => { setQuantity((value) => value - 1); setCartMessage(""); }} disabled={quantity <= 1 || stockQuantity <= 0}>−</button><input id="product-quantity" type="number" min="1" max={Math.max(1, stockQuantity)} value={quantity} disabled={stockQuantity <= 0} onChange={(event) => { setQuantity(Math.max(1, Math.min(stockQuantity, Number(event.target.value) || 1))); setCartMessage(""); }} /><button type="button" aria-label="Increase quantity" onClick={() => { setQuantity((value) => value + 1); setCartMessage(""); }} disabled={quantity >= stockQuantity}>+</button></div>
                <button type="button" className="commerce-button pd-add-button" onClick={addToCart} disabled={stockQuantity <= 0}><Icon name="bag" />{stockQuantity > 0 ? "Add to cart" : "Out of stock"}</button>
                <button type="button" className={`pd-save-button${saved ? " is-saved" : ""}`} onClick={toggleSaved} disabled={saveBusy} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save for later"}><Icon name="heart" fill={saved ? "currentColor" : "none"} /></button>
              </div>
              <p className="pd-cart-message" role="status">{saveMessage || cartMessage}</p>
              <Link href="/cart" className="pd-cart-link">View your cart <Icon name="arrow" width="14" height="14" /></Link>
            </div>

            {shopName && <div className="pd-shop-card"><span className="pd-shop-icon"><Icon name="shop" width="24" height="24" /></span><div><span>Meet the shop</span><Link href={`/shops/${encodeURIComponent(shopUsername || "unknown")}`} aria-disabled={!shopUsername} onClick={(event) => { if (!shopUsername) event.preventDefault(); }}><strong>{shopName}</strong></Link></div><span className="pd-community-label">SocialCart community</span></div>}
            <div className="pd-product-note"><Icon name="check" width="16" height="16" /><span>Discover products. Connect with shops. Find your favorites.</span></div>
          </section>
        </div>

        <section className="pd-reviews" id="product-reviews" aria-labelledby="reviews-title">
          <div className="pd-review-intro"><p className="commerce-eyebrow">Made better by your voice</p><h2 id="reviews-title">Every experience<br />has a story.</h2><p>Love it? Let the community know. Your honest review helps others find their next favorite.</p><div className="pd-review-summary"><span className="pd-stars" aria-hidden="true">★</span><strong>{product.rating ?? "—"}</strong><span>from {reviewCount} {Number(reviewCount) === 1 ? "review" : "reviews"}</span></div></div>
          <form className="pd-review-form" onSubmit={submitReview}>
            <h3>Share your review</h3><p>Tell us what you think about this product.</p>
            <fieldset className="pd-rating-field"><legend>Your rating</legend><div className="pd-rating-options">{[1, 2, 3, 4, 5].map((rating) => <label className={rating <= review.rating ? "selected" : ""} key={rating}><input type="radio" name="rating" value={rating} checked={review.rating === rating} onChange={() => setReview((current) => ({ ...current, rating }))} /><span aria-hidden="true">★</span><span className="pd-sr-only">{rating} {rating === 1 ? "star" : "stars"}</span></label>)}<span className="pd-rating-value">{review.rating} / 5</span></div></fieldset>
            <div className="form-field"><label htmlFor="comment">Your experience</label><textarea id="comment" placeholder="What did you like? What could be better?" value={review.comment} onChange={(event) => setReview((current) => ({ ...current, comment: event.target.value }))} required /></div>
            {reviewMessage && <p className="pd-review-message" role="status">{reviewMessage}</p>}
            <div className="pd-review-footer"><span>A little feedback goes a long way.</span><button type="submit" className="commerce-button" disabled={isSubmitting}>{isSubmitting ? "Posting..." : "Post review"}<Icon name="arrow" width="15" height="15" /></button></div>
          </form>
        </section>

        {similar.length > 0 && (
          <section className="pd-similar" aria-labelledby="similar-title">
            <h2 id="similar-title">You may also like</h2>
            <div className="product-grid">
              {similar.map((item) => {
                const href = accountShell ? accountHref(`/shop/product/${item.id}`) : `/shop/product/${item.id}`;
                const itemSale = item.discountPrice != null && Number(item.discountPrice) < Number(item.price);
                return (
                  <article className="product-card" key={item.id}>
                    <Link href={href}>
                      {item.image ? <img className="product-card-image" src={item.image} alt={item.name} /> : <div className="product-card-image pd-image-placeholder"><Icon name="image" /></div>}
                      <div className="product-card-content">
                        <span className="product-shop">{item.shop}</span>
                        <h3>{item.name}</h3>
                        <div className="product-meta">
                          <span>{formatPrice(itemSale ? item.discountPrice : item.price)}</span>
                          {Number(item.rating) > 0 && <span className="product-rating">★ {Number(item.rating).toFixed(1)}</span>}
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
