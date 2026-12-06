"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { API_ENDPOINTS, apiRequest, getToken } from "../../../lib/api";
import { fetchCategoryHierarchy, getErrorMessage, getProductImage, getProductImages } from "../../../lib/catalog";
import CategoryHierarchyPicker from "../../../components/categories/CategoryHierarchyPicker";
import "../../../commerce.css";

const emptyForm = {
  name: "",
  description: "",
  categoryId: "",
  price: "",
  discountPrice: "",
  stockQuantity: "",
};

export default function ProductCreate() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(editId));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const imagePreviews = useMemo(() => images.map((image) => URL.createObjectURL(image)), [images]);

  useEffect(() => () => imagePreviews.forEach((preview) => URL.revokeObjectURL(preview)), [imagePreviews]);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetchCategoryHierarchy(apiRequest),
      editId ? apiRequest(`${API_ENDPOINTS.productDetails}/${editId}`) : Promise.resolve(null),
    ])
      .then(([nextCategories, productResponse]) => {
        if (!isMounted) return;
        setCategories(nextCategories);
        const product = productResponse?.product || productResponse;
        if (product) {
          setForm({
            name: product.name || "",
            description: product.description || "",
            categoryId: product.categoryId == null ? "" : String(product.categoryId),
            price: product.price ?? "",
            discountPrice: product.discountPrice ?? "",
            stockQuantity: product.stockQuantity ?? "",
          });
          setExistingImages(getProductImages(product).map((image) => getProductImage({ images: [image] })).filter(Boolean));
        }
      })
      .catch((cause) => {
        if (isMounted) setMessage(getErrorMessage(cause, "Could not load product data."));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => { isMounted = false; };
  }, [editId]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const addImages = (event) => {
    const selectedImages = Array.from(event.target.files || []);
    setImages((current) => {
      const existing = new Set(current.map((image) => `${image.name}-${image.size}-${image.lastModified}`));
      return [...current, ...selectedImages.filter((image) => {
        const key = `${image.name}-${image.size}-${image.lastModified}`;
        if (existing.has(key)) return false;
        existing.add(key);
        return true;
      })];
    });
    event.target.value = "";
  };

  const addImageUrls = () => {
    const nextUrls = imageUrlInput.split(/\r?\n|,/).map((url) => url.trim()).filter(Boolean);
    setExistingImages((current) => [...new Set([...current, ...nextUrls])]);
    setImageUrlInput("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (!getToken()) {
      setMessage("Please sign in before publishing a product.");
      return;
    }
    if (!form.categoryId) {
      setMessage("Please select a category.");
      return;
    }
    if (Number(form.price) < 0 || (form.discountPrice && Number(form.discountPrice) < 0) || Number(form.stockQuantity) < 0) {
      setMessage("Price and stock values must be valid non-negative numbers.");
      return;
    }
    const imageUrls = existingImages;
    if (!images.length && !imageUrls.length) {
      setMessage("Add at least one product image file or image URL.");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        categoryId: Number(form.categoryId),
        price: Number(form.price),
        discountPrice: form.discountPrice === "" ? null : Number(form.discountPrice),
        stockQuantity: Number(form.stockQuantity),
        images: imageUrls,
      };
      let body = JSON.stringify(payload);
      const headers = {};
      if (images.length) {
        const multipart = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (key !== "images" && value !== null) multipart.append(key, String(value));
        });
        imageUrls.forEach((url) => multipart.append("images", url));
        images.forEach((image) => multipart.append("images", image, image.name));
        body = multipart;
      }
      await apiRequest(editId ? `${API_ENDPOINTS.productCreate}/${editId}` : API_ENDPOINTS.productCreate, {
        method: editId ? "PUT" : "POST",
        headers,
        body,
      });
      setMessage(editId ? "Product updated successfully." : "Product published successfully.");
      if (!editId) {
        setForm(emptyForm);
        setImages([]);
        setExistingImages([]);
        setImageUrlInput("");
      }
    } catch (cause) {
      setMessage(getErrorMessage(cause, "Could not save product."));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <main className="commerce-page"><div className="commerce-shell empty-state" role="status"><p>Loading product...</p></div></main>;

  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading"><div><h1>{editId ? "Edit product" : "Add a product"}</h1></div></div>
        <form className="form-panel" onSubmit={submit}>
          <h2>Product details</h2>
          {message && <p className="intro-copy" role="alert">{message}</p>}
          <div className="form-grid">
            <div className="form-field wide"><label htmlFor="name">Product name</label><input id="name" name="name" value={form.name} onChange={update} required /></div>
            <div className="form-field wide">
              <label>Category</label>
              {categories.length > 0 ? (
                <CategoryHierarchyPicker categories={categories} value={form.categoryId} onChange={(categoryId) => setForm((current) => ({ ...current, categoryId }))} required />
              ) : (
                <p className="form-error" role="alert">
                  No categories are available. An administrator must create a category before products can be published.
                </p>
              )}
            </div>
            <div className="form-field"><label htmlFor="price">Price</label><input id="price" name="price" type="number" min="0" step="0.01" value={form.price} onChange={update} required /></div>
            <div className="form-field"><label htmlFor="discountPrice">Discount price (optional)</label><input id="discountPrice" name="discountPrice" type="number" min="0" step="0.01" value={form.discountPrice} onChange={update} /></div>
            <div className="form-field"><label htmlFor="stockQuantity">Stock quantity</label><input id="stockQuantity" name="stockQuantity" type="number" min="0" step="1" value={form.stockQuantity} onChange={update} required /></div>
            <div className="form-field wide"><label htmlFor="description">Description</label><textarea id="description" name="description" value={form.description} onChange={update} required /></div>
            <div className="form-field wide"><label htmlFor="imageUrls">Product images</label>
              {existingImages.length > 0 && <div className="image-preview-grid">{existingImages.map((url) => <div className="image-preview-item" key={url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="image-preview" src={url} alt="Existing product" />
                <button type="button" className="image-remove-button" onClick={() => setExistingImages((current) => current.filter((image) => image !== url))}>Remove</button>
              </div>)}</div>}
              <textarea id="imageUrls" name="imageUrls" value={imageUrlInput} onChange={(event) => setImageUrlInput(event.target.value)} placeholder="Add image URL(s), one per line" />
              <button type="button" className="commerce-button light" onClick={addImageUrls} style={{ marginTop: 8 }}>Add image URL</button>
            </div>
            <div className="form-field wide"><label htmlFor="images">Add image files</label><input id="images" name="images" type="file" accept="image/*" multiple onChange={addImages} />
              {imagePreviews.length > 0 && <div className="image-preview-grid">{imagePreviews.map((preview, index) => <div className="image-preview-item" key={preview}><img className="image-preview" src={preview} alt={`Product preview ${index + 1}`} /><button type="button" className="image-remove-button" onClick={() => setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))}>Remove</button></div>)}</div>}
            </div>
          </div>
          <button type="submit" className="commerce-button" style={{ marginTop: 24 }} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editId ? "Save changes" : "Publish product"}</button>
        </form>
      </div>
    </main>
  );
}
