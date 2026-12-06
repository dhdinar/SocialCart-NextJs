"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useAccountSession from "../../components/account/useAccountSession";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import { getProductImage } from "../../lib/catalog";
import styles from "./createPost.module.css";

const POST_TYPES = [
  { value: "GENERAL", label: "General", icon: "message" },
  { value: "PRODUCT_REVIEW", label: "Product Review", icon: "star" },
  { value: "PRODUCT_POST", label: "Product Post", icon: "bag" },
  { value: "PROMOTION", label: "Promotion", icon: "megaphone" },
  { value: "NEW_ARRIVAL", label: "New Arrival", icon: "sparkles" },
  { value: "ANNOUNCEMENT", label: "Announcement", icon: "bell" },
];
const MAX_PHOTOS = 10;
const MAX_FILE_SIZE = 100 * 1024 * 1024;
const PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function Icon({ name, className }) {
  const paths = {
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    bag: <><path d="M5 7h14l1 14H4L5 7Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    megaphone: <><path d="m15 5 6-2v16l-6-2H6a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h9V5ZM15 7v10M6 17l2 5h4l-2-5" /></>,
    sparkles: <><path d="m12 4 2.2 5.8L20 12l-5.8 2.2L12 20l-2.2-5.8L4 12l5.8-2.2L12 4ZM20 2v4M18 4h4M4 3v4M2 5h4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></>,
    image: <><path d="M14 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-6M3 16l6-6 5 5 3-3 4 4M20 1v6M17 4h6" /><circle cx="8" cy="7" r="1" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4L22 2ZM22 2 11 13M11 13v7l4-4" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    check: <path d="m5 12 4 4L19 6" />,
  };
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ProductSummary({ product }) {
  const image = getProductImage(product);
  const price = product.discountPrice ?? product.price;
  return <>
    <span className={styles.productImage}>{image ? <img src={image} alt="" /> : <Icon name="bag" />}</span>
    <span className={styles.productInfo}>
      <strong>{product.name || "Product"}</strong>
      <span>ID {product.id}{price != null && " · $" + price}</span>
    </span>
  </>;
}

function PostComposer({ session }) {
  const router = useRouter();
  const isShop = session.status === "authenticated" && session.identity?.role === "SHOP";
  const canLinkProducts = session.status === "authenticated";
  const [postType, setPostType] = useState("GENERAL");
  const [caption, setCaption] = useState("");
  const [photos, setPhotos] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [productId, setProductId] = useState("");
  const [products, setProducts] = useState([]);
  const [lookup, setLookup] = useState(null);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const fileInput = useRef(null);
  const objectUrls = useRef(new Set());
  const dragDepth = useRef(0);
  const submitting = useRef(false);
  const searchId = productId.trim();
  const currentLookup = lookup?.id === searchId ? lookup : null;
  const productResult = currentLookup?.product;
  const productError = currentLookup?.error;
  const productLoading = Boolean(canLinkProducts && searchId && !currentLookup);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!canLinkProducts || !searchId) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const data = await apiRequest(API_ENDPOINTS.productById(searchId), { signal: controller.signal });
        const product = data.product || data;
        if (!product?.id) throw new Error("No product found for this ID.");
        if (!controller.signal.aborted) setLookup({ id: searchId, product });
      } catch (cause) {
        if (!controller.signal.aborted) setLookup({
          id: searchId,
          error: cause.status === 404 ? "No product found for this ID." : cause.message || "Unable to find that product.",
        });
      }
    }, 450);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [searchId, canLinkProducts]);

  const addPhotos = (selectedFiles) => {
    if (publishing) return;
    const selected = Array.from(selectedFiles || []);
    const available = MAX_PHOTOS - photos.length;
    const valid = selected.filter((file) => PHOTO_TYPES.has(file.type) && file.size <= MAX_FILE_SIZE);
    const issues = [];
    if (selected.some((file) => !PHOTO_TYPES.has(file.type))) issues.push("Choose JPG, PNG or WEBP photos.");
    if (selected.some((file) => file.size > MAX_FILE_SIZE)) issues.push("Each photo must be 100 MB or smaller.");
    if (valid.length > available) issues.push("You can add up to " + MAX_PHOTOS + " photos per post.");
    setUploadError(issues.join(" "));
    const additions = valid.slice(0, available).map((file) => {
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      return { file, url };
    });
    setPhotos((current) => [...current, ...additions]);
  };

  const removePhoto = (photo) => {
    URL.revokeObjectURL(photo.url);
    objectUrls.current.delete(photo.url);
    setPhotos((current) => current.filter((item) => item.url !== photo.url));
    setUploadError("");
  };

  const linkProduct = () => {
    if (!canLinkProducts || !productResult || products.some((product) => String(product.id) === String(productResult.id))) return;
    setProducts((current) => [...current, productResult]);
    setProductId("");
    setLookup(null);
  };

  const publish = async (event) => {
    event.preventDefault();
    if (submitting.current || session.status === "loading") return;
    if (session.status !== "authenticated") { setError("Please sign in to publish your post."); return; }
    if (!caption.trim() && !photos.length) { setError("Add a caption or at least one photo."); return; }
    submitting.current = true;
    setPublishing(true);
    setError("");
    const body = new FormData();
    body.append("caption", caption.trim());
    photos.forEach(({ file }) => body.append("images", file));
    if (isShop) {
      body.append("postType", postType);
    }
    products.forEach((product) => body.append("productIds", product.id));
    try {
      await apiRequest(API_ENDPOINTS.posts, { method: "POST", body });
      router.push("/");
    } catch (cause) {
      setError(cause.status === 401 ? "Your session has expired. Please sign in again." : cause.message || "Unable to publish your post. Please try again.");
    } finally {
      submitting.current = false;
      setPublishing(false);
    }
  };

  return <main className={styles.page}>
    <section className={styles.composer} aria-labelledby="create-post-title">
      <header className={styles.header}>
        <h1 id="create-post-title">Create Post</h1>
        <button type="button" className={styles.closeButton} onClick={() => router.push("/")} disabled={publishing} aria-label="Close create post"><Icon name="close" /></button>
      </header>
      <form onSubmit={publish} aria-busy={publishing}>
        <fieldset className={styles.fields} disabled={publishing || session.status === "loading"}>
          <legend className={styles.srOnly}>Post details</legend>
          {isShop && <fieldset className={styles.postTypes}>
            <legend>Post Type</legend>
            <div className={styles.typeOptions}>
              {POST_TYPES.map((type) => <label className={styles.typeOption} key={type.value}>
                <input type="radio" name="postType" value={type.value} checked={postType === type.value} onChange={() => setPostType(type.value)} />
                <span><Icon name={type.icon} />{type.label}</span>
              </label>)}
            </div>
          </fieldset>}
          <div className={styles.caption}>
            <label htmlFor="post-caption" className={styles.srOnly}>Post caption</label>
            <textarea id="post-caption" value={caption} onChange={(event) => { setCaption(event.target.value); setError(""); }} placeholder="What’s on your mind? Share something with the community..." maxLength={2000} aria-describedby="post-character-count" />
            <span id="post-character-count" className={styles.characterCount}>{caption.length.toLocaleString("en-US")} / 2,000</span>
          </div>
          <div className={styles.uploadSection}>
            <input ref={fileInput} id="post-photos" className={styles.srOnly} type="file" accept="image/jpeg,image/png,image/webp" multiple tabIndex={-1} disabled={photos.length >= MAX_PHOTOS} onChange={(event) => { addPhotos(event.target.files); event.target.value = ""; }} />
            <button type="button" className={styles.dropzone + (dragging ? " " + styles.dragging : "")}
              disabled={photos.length >= MAX_PHOTOS} onClick={() => fileInput.current?.click()}
              onDragEnter={(event) => { event.preventDefault(); dragDepth.current += 1; setDragging(true); }}
              onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
              onDragLeave={(event) => { event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); }}
              onDrop={(event) => { event.preventDefault(); dragDepth.current = 0; setDragging(false); addPhotos(event.dataTransfer.files); }}
              aria-describedby="post-upload-help">
              <Icon name="image" className={styles.uploadIcon} />
              <strong>{photos.length >= MAX_PHOTOS ? "All 10 photos added" : dragging ? "Drop your photos here" : "Add photos"}</strong>
              <span>Drag &amp; drop, or <span className={styles.browse}>click to browse</span></span>
              <small id="post-upload-help">Supports: JPG, PNG, WEBP (max 100 MB each)</small>
            </button>
            {photos.length > 0 && <>
              <p className={styles.photoCount}>{photos.length} / {MAX_PHOTOS} photos added</p>
              <div className={styles.photoGrid}>{photos.map((photo, index) => <div className={styles.photo} key={photo.url}>
                <img src={photo.url} alt={"Selected photo " + (index + 1)} />
                <button type="button" onClick={() => removePhoto(photo)} aria-label={"Remove photo " + (index + 1)}><Icon name="close" /></button>
              </div>)}</div>
            </>}
            {uploadError && <p className={styles.error} role="alert">{uploadError}</p>}
          </div>
          <div className={styles.productSection}>
            <label className={styles.productLabel} htmlFor="post-product-id">Link a Product <span>(Optional)</span></label>
            <div className={styles.productSearch}>
              <Icon name="search" />
              <input id="post-product-id" type="text" inputMode="numeric" value={productId} onChange={(event) => {
                const nextId = event.target.value.replace(/\D/g, "");
                if (nextId !== productId) { setProductId(nextId); setLookup(null); }
              }} placeholder="Search for a product by Product ID..." autoComplete="off" disabled={!canLinkProducts} aria-describedby="post-product-help" />
              {productLoading && <span className={styles.spinner} role="status" aria-label="Finding product" />}
            </div>
            <p className={styles.productHelp} id="post-product-help">{canLinkProducts ? "Enter a Product ID to find and link a product." : "Sign in to find and link a product."}</p>
            {productResult && <div className={styles.productResult}>
              <ProductSummary product={productResult} />
              {products.some((product) => String(product.id) === String(productResult.id))
                ? <span className={styles.linkedStatus}><Icon name="check" />Linked</span>
                : <button type="button" className={styles.linkButton} onClick={linkProduct}><Icon name="plus" />Link Product</button>}
            </div>}
            {productError && <p className={styles.error} role="alert">{productError}</p>}
            {products.length > 0 && <div className={styles.linkedProducts} aria-label="Linked products">
              {products.map((product) => <div className={styles.linkedProduct} key={product.id}>
                <ProductSummary product={product} />
                <button type="button" className={styles.removeProduct} onClick={() => setProducts((current) => current.filter((item) => String(item.id) !== String(product.id)))} aria-label={"Unlink " + (product.name || "product " + product.id)}><Icon name="close" /></button>
              </div>)}
            </div>}
          </div>
        </fieldset>
        {error && <p className={styles.publishError} role="alert">{error}{(session.status === "anonymous" || error.includes("sign in")) && <> <Link href="/authentication/login">Sign in</Link></>}</p>}
        <footer className={styles.footer}>
          <button type="button" className={styles.cancelButton} onClick={() => router.push("/")} disabled={publishing}>Cancel</button>
          <button type="submit" className={styles.publishButton} disabled={publishing || session.status === "loading"}>
            {publishing ? <span className={styles.spinner} /> : <Icon name="send" />}{publishing ? "Publishing..." : "Publish"}
          </button>
        </footer>
      </form>
    </section>
  </main>;
}

export default function CreatePost() {
  const session = useAccountSession();
  return <PostComposer key={session.sessionKey || session.status} session={session} />;
}
