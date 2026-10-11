"use client";

import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../../../lib/api";
import "../../../commerce.css";

export default function ProductCreate() {
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Home",
    price: "",
  });
  const [images, setImages] = useState([]);
  const [message, setMessage] = useState("");
  const imagePreviews = useMemo(
    () => images.map((image) => URL.createObjectURL(image)),
    [images],
  );
  useEffect(
    () => () => imagePreviews.forEach((preview) => URL.revokeObjectURL(preview)),
    [imagePreviews],
  );
  const update = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  const submit = async (event) => {
    event.preventDefault();
    if (!images.length) {
      setMessage("Please add at least one product picture.");
      return;
    }

    try {
      const token = getToken();
      if (!token) {
        setMessage("Please sign in before publishing a product.");
        return;
      }

      const payload = new FormData();
      payload.append("token", token);
      payload.append("name", form.name);
      payload.append("description", form.description);
      payload.append("category", form.category);
      payload.append("price", form.price);
      images.forEach((image) => payload.append("images", image));

      await apiRequest(API_ENDPOINTS.products, {
        method: "POST",
        body: payload,
      });
      setMessage("Product published successfully.");
      setForm({
        name: "",
        description: "",
        category: "Home",
        price: "",
      });
      setImages([]);
    } catch (error) {
      setMessage(error.message || "Could not publish product.");
    }
  };
  const addImages = (event) => {
    const selectedImages = Array.from(event.target.files || []);
    setImages((current) => {
      const existing = new Set(
        current.map((image) => `${image.name}-${image.size}-${image.lastModified}`),
      );
      return [
        ...current,
        ...selectedImages.filter((image) => {
          const key = `${image.name}-${image.size}-${image.lastModified}`;
          if (existing.has(key)) return false;
          existing.add(key);
          return true;
        }),
      ];
    });
    event.target.value = "";
  };
  const removeImage = (indexToRemove) => {
    setImages((current) =>
      current.filter((_, index) => index !== indexToRemove),
    );
  };
  return (
    <main className="commerce-page">
      <div className="commerce-shell">
        <div className="commerce-heading">
          <div>

            <h1>Add a product</h1>
          </div>
          
        </div>
        <form className="form-panel" onSubmit={submit}>
          <h2>Product details</h2>
          {message && <p className="intro-copy">{message}</p>}
          <div className="form-grid">
            <div className="form-field wide">
              <label htmlFor="name">Product name</label>
              <input
                id="name"
                name="name"
                value={form.name}
                onChange={update}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={update}
              >
                <option>Home</option>
                <option>Workspace</option>
                <option>Accessories</option>
                <option>Wellness</option>
                <option>Slow fashion</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="price">Price</label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={update}
                required
              />
            </div>
            <div className="form-field wide">
              <label htmlFor="images">Product pictures</label>
              <input
                id="images"
                name="images"
                type="file"
                accept="image/*"
                multiple
                onChange={addImages}
              />
              {imagePreviews.length > 0 && (
                <div className="image-preview-grid">
                  {imagePreviews.map((preview, index) => (
                    <div className="image-preview-item" key={preview}>
                      <img
                        className="image-preview"
                        src={preview}
                        alt={`Product preview ${index + 1}`}
                      />
                      <button
                        type="button"
                        className="image-remove-button"
                        onClick={() => removeImage(index)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="form-field wide">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={update}
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="commerce-button"
            style={{ marginTop: 24 }}
          >
            Publish product
          </button>
        </form>
      </div>
    </main>
  );
}

/*
Request: POST /api/products (Authorization: Bearer <jwt>)
{ "name": "Morrow ceramic set", "description": "Handmade ceramic set", "category": "Home", "price": 48, "images": ["file-1.jpg", "file-2.jpg"] }
Response: { "id": "product-1", "message": "Product created" }
*/
