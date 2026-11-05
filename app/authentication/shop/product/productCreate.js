"use client";

import { useEffect, useMemo, useState } from "react";
import {
  API_ENDPOINTS,
  apiRequest,
  getToken,
} from "../../../lib/api";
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const imagePreviews = useMemo(() => {
    return images.map((image) => URL.createObjectURL(image));
  }, [images]);

  useEffect(() => {
    return () => {
      imagePreviews.forEach((preview) => {
        URL.revokeObjectURL(preview);
      });
    };
  }, [imagePreviews]);

  const update = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const addImages = (event) => {
    const selectedImages = Array.from(event.target.files || []);

    setImages((current) => {
      const existing = new Set(
        current.map(
          (image) =>
            `${image.name}-${image.size}-${image.lastModified}`,
        ),
      );

      const newImages = selectedImages.filter((image) => {
        const key = `${image.name}-${image.size}-${image.lastModified}`;

        if (existing.has(key)) {
          return false;
        }

        existing.add(key);
        return true;
      });

      return [...current, ...newImages];
    });

    // Allows selecting the same file again later.
    event.target.value = "";
  };

  const removeImage = (indexToRemove) => {
    setImages((current) =>
      current.filter((_, index) => index !== indexToRemove),
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!form.name.trim()) {
      setMessage("Please enter a product name.");
      return;
    }

    if (!form.description.trim()) {
      setMessage("Please enter a product description.");
      return;
    }

    if (!form.price || Number(form.price) < 0) {
      setMessage("Please enter a valid price.");
      return;
    }

    if (!images.length) {
      setMessage("Please add at least one product picture.");
      return;
    }

    const token = getToken();

    if (!token) {
      setMessage("Please sign in before publishing a product.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = new FormData();

      payload.append("name", form.name.trim());
      payload.append("description", form.description.trim());
      payload.append("category", form.category);
      payload.append("price", String(form.price));

      images.forEach((image) => {
        payload.append("images", image, image.name);
      });

      await apiRequest(API_ENDPOINTS.productCreate, {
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
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not publish product.",
      );
    } finally {
      setIsSubmitting(false);
    }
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

          {message && (
            <p className="intro-copy">
              {message}
            </p>
          )}

          <div className="form-grid">
            <div className="form-field wide">
              <label htmlFor="name">
                Product name
              </label>

              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={update}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="category">
                Category
              </label>

              <select
                id="category"
                name="category"
                value={form.category}
                onChange={update}
                required
              >
                <option value="Home">
                  Home
                </option>

                <option value="Workspace">
                  Workspace
                </option>

                <option value="Accessories">
                  Accessories
                </option>

                <option value="Wellness">
                  Wellness
                </option>

                <option value="Slow fashion">
                  Slow fashion
                </option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="price">
                Price
              </label>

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
              <label htmlFor="images">
                Product pictures
              </label>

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
                    <div
                      className="image-preview-item"
                      key={preview}
                    >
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
              <label htmlFor="description">
                Description
              </label>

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
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Publishing..."
              : "Publish product"}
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
