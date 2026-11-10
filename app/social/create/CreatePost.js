"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS, apiRequest, getToken } from "../../lib/api";
import { getIdentity } from "../../lib/auth";
import { getProductImage } from "../../lib/catalog";
import "../../page.css";
import "../social.css";

export default function CreatePost() {
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [productId, setProductId] = useState("");
  const [products, setProducts] = useState([]);
  const [productResult, setProductResult] = useState(null);
  const [productLoading, setProductLoading] = useState(false);
  const [productError, setProductError] = useState("");
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [role, setRole] = useState("USER");

  useEffect(() => {
    const token = getToken();
    setRole(getIdentity(token, window.localStorage.getItem("role")).role);
  }, []);

  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview)), [previews]);

  useEffect(() => {
    if (role !== "SHOP" || !productId.trim()) {
      setProductResult(null);
      setProductError("");
      setProductLoading(false);
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      setProductLoading(true);
      setProductError("");
      try {
        const data = await apiRequest(API_ENDPOINTS.productById(productId.trim()));
        const product = data.product || data;
        if (!product?.id) throw new Error("No product found for this ID.");
        if (products.some((item) => String(item.id) === String(product.id))) {
          setProductResult(null);
          setProductError("This product is already linked.");
        } else {
          setProductResult(product);
        }
      } catch (cause) {
        setProductResult(null);
        setProductError(cause.status === 404 ? "No product found for this ID." : cause.message || "Unable to find that product.");
      } finally {
        setProductLoading(false);
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [productId, products, role]);

  const selectImages = (event) => {
    const selected = Array.from(event.target.files || []).slice(0, 10 - files.length);
    setFiles((current) => [...current, ...selected]);
    setPreviews((current) => [...current, ...selected.map((file) => URL.createObjectURL(file))]);
    event.target.value = "";
  };
  const removeImage = (index) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setPreviews((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };
  const linkProduct = () => {
    if (!productResult) return;
    setProducts((current) => [...current, productResult]);
    setProductResult(null);
    setProductId("");
    setProductError("");
  };
  const publish = async (event) => {
    event.preventDefault();
    if (!caption.trim() && !files.length) { setError("Add a caption or at least one image."); return; }
    setPublishing(true);
    setError("");
    const body = new FormData();
    body.append("caption", caption.trim());
    files.forEach((file) => body.append("images", file));
    products.forEach((product) => body.append("productIds", product.id));
    try {
      await apiRequest(API_ENDPOINTS.posts, { method: "POST", body });
      router.push("/");
    } catch (cause) {
      setError(cause.message || "The post endpoint is unavailable. Please try again.");
    } finally {
      setPublishing(false);
    }
  };

  return <main className="post-create-page"><div className="post-create-shell"><p className="eyebrow">Share a find</p><h1>Create post</h1><p className="intro-copy">Share a photo, a thought, or products from your shop with the SocialCart community.</p><form className="post-create-form" onSubmit={publish}><label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="What are you discovering?" maxLength={2000} /></label><label>Photos <span className="post-upload"><input type="file" accept="image/*" multiple onChange={selectImages} disabled={files.length >= 10} />{files.length}/10 images selected</span></label>{previews.length > 0 && <div className="post-preview-grid">{previews.map((preview, index) => <div className="post-preview" key={preview}><img src={preview} alt={`Preview ${index + 1}`} /><button type="button" onClick={() => removeImage(index)} aria-label={`Remove image ${index + 1}`}>×</button></div>)}</div>}{role === "SHOP" && <fieldset><legend>Link products from your shop</legend><p className="form-help">Start typing a Product ID. The matching product will appear automatically. If you do not link a product, this will publish as a normal post.</p><div className="product-search-row"><input value={productId} onChange={(event) => setProductId(event.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Product ID, e.g. 35" aria-label="Product ID" />{productLoading && <span className="product-search-status">Searching…</span>}</div>{productResult && <div className="product-result"><img src={getProductImage(productResult)} alt="" /><div><strong>{productResult.name}</strong><span>ID {productResult.id} · ${productResult.discountPrice ?? productResult.price}</span></div><button type="button" onClick={linkProduct}>Link Product</button></div>}{productError && <p className="form-error" role="alert">{productError}</p>}{products.length > 0 && <div className="selected-products"><h3>Linked products</h3>{products.map((product) => <div className="selected-product" key={product.id}><img src={getProductImage(product)} alt="" /><span>{product.name} · ${product.discountPrice ?? product.price}</span><button type="button" onClick={() => setProducts((current) => current.filter((item) => item.id !== product.id))}>Remove</button></div>)}</div>}</fieldset>}{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="create-button" disabled={publishing}>{publishing ? "Publishing…" : "Publish post"}</button></form></div></main>;
}
