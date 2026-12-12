"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS, apiRequest, getToken } from "../lib/api";
import {
  fetchCategoryHierarchy,
  getCategoryParentId,
  getProductImage,
  getProducts,
  getShopImage,
} from "../lib/catalog";
import { getStoredCart, saveCart } from "../shopData";
import { buildSubcategoryCollections } from "./categoryCollections";
import "./eHome.css";

const ASSETS = "/images/ehome/";
const PAGE_SIZE = 6;
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();
const asArray = (...values) => values.find(Array.isArray) || [];
const internalHref = (href, fallback = "/shop") =>
  typeof href === "string" &&
    href.startsWith("/") &&
    !href.startsWith("//") &&
    !href.includes("\\")
    ? href
    : fallback;
const categoryHref = (id) => `/shop?categoryId=${encodeURIComponent(id)}`;
const productHref = (product) =>
  `/shop/product/${encodeURIComponent(product.id)}`;
const sellerName = (shop) =>
  shop?.shopname || shop?.shopName || shop?.name || "";
const sellerUsername = (shop) =>
  String(
    shop?.username ||
    shop?.shopUsername ||
    shop?.handle ||
    shop?.owner?.username ||
    "",
  ).replace(/^@/, "");
const productShop = (product) =>
  typeof product.shop === "object"
    ? sellerName(product.shop)
    : product.shop || product.shopName || "";
const productCategory = (product) =>
  typeof product.category === "object"
    ? product.category?.name || ""
    : product.category || "";
const priceOf = (product) => {
  const price =
    product.price == null || product.price === "" ? NaN : Number(product.price);
  const discount =
    product.discountPrice == null ? NaN : Number(product.discountPrice);
  return Number.isFinite(discount) && discount >= 0 && discount < price
    ? discount
    : price >= 0
      ? price
      : NaN;
};
const isSale = (product) => priceOf(product) < Number(product.price);
const newestFirst = (a, b) => {
  const dateDifference = Date.parse(b.createdAt) - Date.parse(a.createdAt);
  return Number.isFinite(dateDifference) && dateDifference !== 0
    ? dateDifference
    : String(b.id).localeCompare(String(a.id), undefined, { numeric: true });
};

const DEFAULT_HERO = {

  title: "Discover products\nyou’ll love.",
  description:
    "Discover great finds from shops across SocialCart.\n\n",
  imageUrl: `${ASSETS}d2.jpeg`,
  //imageUrl: `${ASSETS}d4.png`,
  imageAlt: "A man in white loungewear seated in a sculptural orange chair",
  primaryAction: { label: "Shop now", href: "/shop" },
  secondaryAction: { label: "Explore collections", href: "/shop" },
};
const DEFAULT_HIGHLIGHTS = [
  {
    icon: "shop",
    title: "Independent shops",
    description: "Something a little different",
  },
  {
    icon: "tracking",
    title: "Order tracking",
    description: "Keep up with every order",
  },
  {
    icon: "spark",
    title: "Made for you",
    description: "Find your everyday favorites",
  },
];
const DEFAULT_BENEFITS = [
  {
    icon: "truck",
    title: "Delivery options",
    description: "Find details at checkout",
  },
  {
    icon: "support",
    title: "Shop support",
    description: "Connect with your sellers",
  },
  {
    icon: "tracking",
    title: "Track your orders",
    description: "Your updates in one place",
  },
  {
    icon: "shop",
    title: "Independent brands",
    description: "Many shops. One destination.",
  },
];

function Icon({ name = "arrow", size = 20, ...props }) {
  const paths = {
    arrow: <path d="M4 12h16m-5-5 5 5-5 5" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    bag: (
      <>
        <path d="M5 7h14l1 14H4L5 7Z" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    shop: (
      <>
        <path d="m3 10 2-7h14l2 7M5 10v11h14V10M9 21v-7h6v7" />
        <path d="M3 10c0 4 6 4 6 0 0 4 6 4 6 0 0 4 6 4 6 0" />
      </>
    ),
    spark: (
      <path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z" />
    ),
    truck: (
      <>
        <path d="M3 5h11v12H3V5Zm11 5h4l3 4v3h-7" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="18" cy="18" r="2" />
        <path d="M1 9h5M1 12h4" />
      </>
    ),
    tracking: (
      <>
        <path d="M12 3 3 7v6c0 5 9 9 9 9s9-4 9-9V7l-9-4Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    support: (
      <>
        <path d="M4 14v-3a8 8 0 0 1 16 0v3M4 11H2v7h4v-7H4Zm16 0h2v7h-4v-7h2ZM20 18c0 3-3 4-6 4h-2" />
      </>
    ),
    returns: (
      <>
        <path d="M3 10h12a6 6 0 0 1 0 12h-3M7 5l-5 5 5 5M14 3h7v10" />
      </>
    ),
    payment: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M6 15h3" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8" cy="8" r="1" />
        <path d="m3 17 6-6 4 4 3-3 5 5" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.spark}
    </svg>
  );
}

function StoreImage({ src, alt = "", sizes, preload = false, className = "" }) {
  const [failedSource, setFailedSource] = useState("");
  if (typeof src !== "string" || !src || failedSource === src) {
    return (
      <span className="eh-image-placeholder">
        <Icon name="image" size={28} />
        <span>Image coming soon</span>
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      unoptimized={!src.startsWith("/")}
      className={className}
      onError={() => setFailedSource(src)}
    />
  );
}

function Benefit({ benefit }) {
  return (
    <div className="eh-benefit">
      <Icon name={benefit.icon} size={26} />
      <div>
        <strong>{benefit.title}</strong>
        <span>{benefit.description}</span>
      </div>
    </div>
  );
}

function ProductCard({ product, onAdd, onShop, added }) {
  const stock =
    product.stockQuantity == null ? Infinity : Number(product.stockQuantity);
  const unavailable = stock <= 0 || !Number.isFinite(priceOf(product));
  const rating = Math.min(5, Math.max(0, Number(product.rating) || 0));
  const reviews = Array.isArray(product.reviews)
    ? product.reviews.length
    : Number(product.reviewCount ?? product.reviews) || 0;
  const isNew =
    Number.isFinite(Date.parse(product.createdAt)) &&
    Date.now() - Date.parse(product.createdAt) >= 0 &&
    Date.now() - Date.parse(product.createdAt) < 30 * 86400000;
  return (
    <article className="eh-product">
      <div className="eh-product-media">
        <Link
          className="eh-product-image"
          href={productHref(product)}
          aria-label={`View ${product.name}`}
        >
          <StoreImage
            src={getProductImage(product)}
            alt={product.name}
            sizes="(max-width: 600px) 44vw, (max-width: 1000px) 29vw, 18vw"
          />
        </Link>
        {unavailable ? (
          <span className="eh-badge">Sold out</span>
        ) : isSale(product) ? (
          <span className="eh-badge eh-badge-sale">
            −{Math.round((1 - priceOf(product) / Number(product.price)) * 100)}%
          </span>
        ) : isNew ? (
          <span className="eh-badge eh-badge-new">New</span>
        ) : null}
        <button
          type="button"
          className={`eh-quick-add${added ? " is-added" : ""}`}
          disabled={unavailable}
          onClick={() => onAdd(product)}
          aria-label={
            unavailable
              ? `${product.name} is unavailable`
              : `Add ${product.name} to cart`
          }
        >
          <Icon name={added ? "check" : "bag"} size={16} />
          {unavailable
            ? "Unavailable"
            : added
              ? "Added to cart"
              : "Add to cart"}
        </button>
      </div>
      <h3>
        <Link href={productHref(product)}>{product.name}</Link>
      </h3>
      <div className={`eh-price${isSale(product) ? " is-sale" : ""}`}>
        <strong>
          {Number.isFinite(priceOf(product))
            ? money.format(priceOf(product))
            : "Price unavailable"}
        </strong>
        {isSale(product) && <del>{money.format(Number(product.price))}</del>}
      </div>
      {rating > 0 && (
        <div
          className="eh-rating"
          aria-label={`${rating.toFixed(1)} out of 5 stars${reviews ? `, ${reviews} reviews` : ""}`}
        >
          <span className="eh-stars" aria-hidden="true">
            <span style={{ width: `${(rating / 5) * 100}%` }}>★★★★★</span>★★★★★
          </span>
          <span>{reviews ? `(${reviews})` : rating.toFixed(1)}</span>
        </div>
      )}
      {productShop(product) && (
        <button
          className="eh-product-seller"
          type="button"
          onClick={() => onShop(product)}
        >
          <Icon name="shop" size={12} />
          {productShop(product)}
        </button>
      )}
    </article>
  );
}

function ProductSkeletons() {
  return (
    <div
      className="eh-product-grid"
      role="status"
      aria-label="Loading products"
    >
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <div key={item} aria-hidden="true">
          <div className="eh-skeleton eh-skeleton-image" />
          <div className="eh-skeleton eh-skeleton-line" />
          <div className="eh-skeleton eh-skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

function HeroProduct({ product, index }) {
  return (
    <Link
      className={`eh-hero-product eh-hero-product-${index + 1}`}
      href={productHref(product)}
      aria-label={`Discover ${product.name}`}
    >
      <span className="eh-hero-product-image">
        <StoreImage src={getProductImage(product)} alt="" sizes="100px" />
      </span>
      <span>{product.name}</span>
      <strong>
        {Number.isFinite(priceOf(product))
          ? money.format(priceOf(product))
          : "View product"}
      </strong>
    </Link>
  );
}

function FeaturedProduct({ product, bestSeller, onAdd, added }) {
  return (
    <article className="eh-featured-product">
      <Link
        className="eh-featured-image"
        href={productHref(product)}
        aria-label={`View ${product.name}`}
      >
        <StoreImage
          src={getProductImage(product)}
          alt={product.name}
          sizes="(max-width: 700px) 40vw, 15vw"
        />
        <span>{bestSeller ? "Bestseller" : "Featured"}</span>
      </Link>
      <div className="eh-featured-copy">
        <h3>
          <Link href={productHref(product)}>{product.name}</Link>
        </h3>
        <strong>
          {Number.isFinite(priceOf(product))
            ? money.format(priceOf(product))
            : "Price unavailable"}
        </strong>
        {Number(product.rating) > 0 && (
          <span className="eh-featured-rating">
            ★ <span>{Math.min(5, Number(product.rating)).toFixed(1)}</span>
          </span>
        )}
        <p>
          {product.description ||
            `Discover more from ${productShop(product) || "our independent shops"}.`}
        </p>
        <button
          type="button"
          className="eh-button eh-button-dark"
          disabled={
            (product.stockQuantity != null &&
              Number(product.stockQuantity) <= 0) ||
            !Number.isFinite(priceOf(product))
          }
          onClick={() => onAdd(product)}
        >
          {added ? "Added" : "Quick add"}
          <Icon name={added ? "check" : "bag"} size={14} />
        </button>
      </div>
    </article>
  );
}

function OfferCountdown({ endsAt }) {
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    const end = Date.parse(endsAt);
    if (!Number.isFinite(end)) return;
    const update = () =>
      setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  if (remaining == null) return null;
  if (!remaining)
    return <p className="eh-offer-ended">This offer has ended.</p>;
  const units = [
    Math.floor(remaining / 86400),
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ];
  return (
    <div
      className="eh-countdown"
      role="timer"
      aria-label="Time remaining for this offer"
    >
      {units.map((value, index) => (
        <span key={index}>
          <strong>{String(value).padStart(2, "0")}</strong>
          <small>{["Days", "Hours", "Mins", "Secs"][index]}</small>
        </span>
      ))}
    </div>
  );
}

function ShopCard({ shop, onExplore }) {
  const username = sellerUsername(shop);
  return (
    <article className="eh-shop-card">
      <div className="eh-shop-preview">
        {shop.products.length ? (
          shop.products.slice(0, 3).map((product) => (
            <div key={product.id}>
              <StoreImage
                src={getProductImage(product)}
                alt={product.name}
                sizes="(max-width: 700px) 30vw, 12vw"
              />
            </div>
          ))
        ) : (
          <span className="eh-shop-monogram">{shop.name.charAt(0)}</span>
        )}
      </div>
      <div className="eh-shop-information">
        <div className="eh-shop-logo">
          {getShopImage(shop) ? (
            <StoreImage src={getShopImage(shop)} alt="" sizes="44px" />
          ) : (
            <Icon name="shop" size={22} />
          )}
        </div>
        <div>
          <h3>{shop.name}</h3>
          <p>
            {shop.description || shop.bio || "An independent point of view."}
          </p>
        </div>
        {username ? (
          <Link
            href={`/shops/${encodeURIComponent(username)}`}
            className="eh-shop-visit"
            aria-label={`Visit ${shop.name}`}
          >
            <Icon />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => onExplore(shop)}
            className="eh-shop-visit"
            aria-label={`Explore ${shop.name}`}
          >
            <Icon />
          </button>
        )}
      </div>
    </article>
  );
}

function findVendor(vendors, product) {
  const id = product.shopId ?? product.shop?.id;
  const username =
    product.shopUsername ||
    sellerUsername(typeof product.shop === "object" ? product.shop : null);
  if (id != null) {
    return (
      vendors.find(
        (shop) => shop.id != null && String(shop.id) === String(id),
      ) ||
      vendors.find(
        (shop) =>
          shop.id == null &&
          (username
            ? normalize(sellerUsername(shop)) === normalize(username)
            : normalize(shop.name) === normalize(productShop(product))),
      )
    );
  }
  if (username)
    return (
      vendors.find(
        (shop) => normalize(sellerUsername(shop)) === normalize(username),
      ) ||
      vendors.find(
        (shop) =>
          !sellerUsername(shop) &&
          normalize(shop.name) === normalize(productShop(product)),
      )
    );
  return vendors.find(
    (shop) => normalize(shop.name) === normalize(productShop(product)),
  );
}

export default function EHome() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [shops, setShops] = useState([]);
  const [homepage, setHomepage] = useState({});
  const [state, setState] = useState("loading");
  const [version, setVersion] = useState(0);
  const [selection, setSelection] = useState("new");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedShop, setSelectedShop] = useState("");
  const [draftQuery, setDraftQuery] = useState("");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState({ id: "", message: "" });
  const [recommended, setRecommended] = useState({ products: [], personal: false });

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(15000),
    ]);
    apiRequest(API_ENDPOINTS.products, { signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setProducts(
          getProducts(data).filter(
            (product) =>
              product.id != null &&
              !["INACTIVE", "DRAFT", "ARCHIVED", "DELETED"].includes(
                String(product.status || "").toUpperCase(),
              ),
          ),
        );
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("error");
      });

    fetchCategoryHierarchy((endpoint) => apiRequest(endpoint, { signal }))
      .then((data) => {
        if (!controller.signal.aborted) setCategories(data);
      })
      .catch(() => { });
    apiRequest(API_ENDPOINTS.shops, { signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setShops(asArray(data, data?.shops, data?.content, data?.data));
      })
      .catch(() => { });
    // Personal picks with a JWT, trending products for guests. Optional: the page works without it.
    const personal = Boolean(getToken());
    apiRequest(`${API_ENDPOINTS.recommendedProducts}?limit=12`, { signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setRecommended({ products: getProducts(data).filter((product) => product.id != null), personal });
      })
      .catch(() => {
        if (!controller.signal.aborted) setRecommended({ products: [], personal });
      });
    // This new merchandising endpoint is optional until the backend is implemented.
    apiRequest(API_ENDPOINTS.storefrontHome, { signal })
      .then((data) => {
        if (
          !controller.signal.aborted &&
          data &&
          typeof data === "object" &&
          !Array.isArray(data)
        )
          setHomepage(data);
      })
      .catch(() => { });
    return () => controller.abort();
  }, [version]);

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1);
    window.addEventListener("auth-change", refresh);
    return () => window.removeEventListener("auth-change", refresh);
  }, []);
  useEffect(() => {
    if (!notice.message) return;
    const timeout = window.setTimeout(
      () => setNotice({ id: "", message: "" }),
      4500,
    );
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const vendors = useMemo(() => {
    const records = [];
    [...asArray(homepage.shops), ...shops].forEach((shop) => {
      const name = sellerName(shop);
      const key =
        shop.id != null
          ? `id:${shop.id}`
          : sellerUsername(shop)
            ? `user:${normalize(sellerUsername(shop))}`
            : `name:${normalize(name)}`;
      if (
        name &&
        !records.some(
          (record) =>
            record.key === key ||
            (sellerUsername(shop) &&
              normalize(sellerUsername(record)) ===
              normalize(sellerUsername(shop))),
        )
      )
        records.push({ ...shop, name, key, products: [] });
    });
    products.forEach((product) => {
      if (!productShop(product)) return;
      let vendor = findVendor(records, product);
      if (!vendor) {
        const id = product.shopId ?? product.shop?.id;
        const username =
          product.shopUsername ||
          sellerUsername(
            typeof product.shop === "object" ? product.shop : null,
          );
        vendor = {
          ...(typeof product.shop === "object" ? product.shop : {}),
          id,
          username,
          name: productShop(product),
          key:
            id != null
              ? `id:${id}`
              : username
                ? `user:${normalize(username)}`
                : `name:${normalize(productShop(product))}`,
          products: [],
        };
        records.push(vendor);
      }
      vendor.products.push(product);
    });
    return records;
  }, [products, shops, homepage.shops]);

  const collections = useMemo(() => {
    const items = new Map();
    const curated = asArray(homepage.categories);
    const rootIds = new Set(
      categories
        .filter((category) => !getCategoryParentId(category))
        .map((category) => String(category.id)),
    );
    // Keep the existing overview cards at their original two levels.
    const overview = categories.filter(
      (category) =>
        !getCategoryParentId(category) ||
        rootIds.has(getCategoryParentId(category)),
    );
    (curated.length ? curated : overview).forEach((category) => {
      if (
        category.id != null &&
        category.name &&
        !items.has(String(category.id))
      )
        items.set(String(category.id), {
          ...category,
          id: String(category.id),
        });
    });
    products.forEach((product) => {
      if (product.categoryId == null || !productCategory(product)) return;
      const id = String(product.categoryId);
      if (!curated.length && !items.has(id))
        items.set(id, { id, name: productCategory(product) });
    });
    return [...items.values()].map((category) => {
      const matches = products.filter(
        (product) => String(product.categoryId) === category.id,
      );
      const name = normalize(category.name);
      const image =
        name === "women"
          ? `${ASSETS}editorial.jpg`
          : category.imageUrl || category.image || getProductImage(matches[0]);
      const fallback =
        name === "men"
          ? `${ASSETS}hero-marketplace-dinar.webp`
          : /women|fashion|clothing/.test(name)
            ? DEFAULT_HERO.imageUrl
            : /bag|accessor/.test(name)
              ? `${ASSETS}promo-bag-v2.webp`
              : /glass/.test(name)
                ? `${ASSETS}promo-sunglasses-v2.webp`
                : "";
      return {
        ...category,
        imageUrl: typeof image === "string" && image ? image : fallback,
        portrait: "",
        count: category.productCount ?? (matches.length || null),
      };
    });
  }, [products, categories, homepage.categories]);

  const subcategoryCollections = useMemo(
    () => buildSubcategoryCollections(categories, products),
    [categories, products],
  );

  const filteredProducts = useMemo(() => {
    let items = [...products];
    if (selectedCategory)
      items = items.filter(
        (product) => String(product.categoryId) === selectedCategory,
      );
    if (selectedShop) {
      const vendor = vendors.find((shop) => shop.key === selectedShop);
      const ids = new Set(
        vendor?.products.map((product) => String(product.id)) || [],
      );
      items = items.filter((product) => ids.has(String(product.id)));
    }
    if (query)
      items = items.filter((product) =>
        normalize(
          `${product.name} ${productShop(product)} ${productCategory(product)}`,
        ).includes(normalize(query)),
      );
    if (selection === "new") items.sort(newestFirst);
    else if (selection === "sale")
      items = items
        .filter(isSale)
        .sort(
          (a, b) =>
            1 -
            priceOf(b) / Number(b.price) -
            (1 - priceOf(a) / Number(a.price)),
        );
    else if (Array.isArray(homepage.featuredProductIds)) {
      const order = new Map(
        homepage.featuredProductIds.map((id, index) => [String(id), index]),
      );
      items.sort(
        (a, b) =>
          (order.get(String(a.id)) ?? Infinity) -
          (order.get(String(b.id)) ?? Infinity),
      );
    }
    return items;
  }, [
    products,
    vendors,
    selectedCategory,
    selectedShop,
    query,
    selection,
    homepage.featuredProductIds,
  ]);

  const hero = { ...DEFAULT_HERO, ...homepage.hero };
  const highlights = asArray(homepage.heroHighlights).length
    ? homepage.heroHighlights.slice(0, 3)
    : DEFAULT_HIGHLIGHTS;
  const benefits = asArray(homepage.benefits).length
    ? homepage.benefits.slice(0, 4)
    : DEFAULT_BENEFITS;
  const saleProducts = products.filter(isSale);
  const maxDiscount = saleProducts.length
    ? Math.round(
      Math.max(
        ...saleProducts.map(
          (product) => (1 - priceOf(product) / Number(product.price)) * 100,
        ),
      ),
    )
    : 0;
  const defaultPromotions = [
    {
      id: "sale",
      eyebrow: maxDiscount
        ? "FRESH FINDS. BETTER PRICES."
        : "THE EVERYDAY EDIT",
      title: maxDiscount
        ? `Up to ${maxDiscount}% off`
        : "More good things.\nMore possibilities.",
      description: maxDiscount
        ? "Discover offers from across our shops."
        : "Your next favorite is waiting to be found.",
      imageUrl: `${ASSETS}shoe.webp`,
      imageAlt: "A white sneaker on a vivid orange studio backdrop",
      ctaLabel: "Shop offers",
      action: maxDiscount ? "sale" : "trending",
      theme: "orange",
    },
    {
      id: "new",
      eyebrow: "NEW COLLECTIONS",
      title: "A fresh perspective.",
      description: "Explore new arrivals. Find your next favorite.",
      imageUrl: `${ASSETS}kiara-y.webp`,
      imageAlt: "An athlete in black activewear with orange studio accents",
      ctaLabel: "Shop new arrivals",
      action: "new",
      theme: "dark",
    },
  ];
  const promotions = asArray(homepage.promotions).length
    ? homepage.promotions.slice(0, 2)
    : defaultPromotions;
  const brands = asArray(homepage.brands).length
    ? homepage.brands.slice(0, 6)
    : vendors
      .slice(0, 6)
      .map((shop) => ({
        name: shop.name,
        href: sellerUsername(shop)
          ? `/shops/${encodeURIComponent(sellerUsername(shop))}`
          : "",
        key: shop.key,
      }));
  const productCategories = [
    ...new Map(
      products
        .filter(
          (product) => product.categoryId != null && productCategory(product),
        )
        .map((product) => [
          String(product.categoryId),
          { id: String(product.categoryId), name: productCategory(product) },
        ]),
    ).values(),
  ];
  const byId = new Map(
    products.map((product) => [String(product.id), product]),
  );
  const heroProducts = asArray(homepage.heroProductIds).length
    ? homepage.heroProductIds
      .map((id) => byId.get(String(id)))
      .filter(Boolean)
      .slice(0, 4)
    : [...products].sort(newestFirst).slice(0, 4);
  const bestSellers = asArray(homepage.bestSellerProductIds)
    .map((id) => byId.get(String(id)))
    .filter(Boolean)
    .slice(0, 3);
  const featuredProducts = bestSellers.length
    ? bestSellers
    : [...products]
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
      .slice(0, 3);
  const activeVendor = vendors.find((shop) => shop.key === selectedShop);
  const clearFilters = () => {
    setSelection("trending");
    setSelectedCategory("");
    setSelectedShop("");
    setQuery("");
    setDraftQuery("");
    setVisibleCount(PAGE_SIZE);
  };
  const scrollToProducts = () =>
    document
      .getElementById("eh-products")
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  const exploreShop = (shopOrProduct) => {
    const shop = shopOrProduct.key
      ? shopOrProduct
      : findVendor(vendors, shopOrProduct);
    if (!shop) return;
    clearFilters();
    setSelectedShop(shop.key);
    setVisibleCount(10);
    scrollToProducts();
  };
  const chooseCollection = (value) => {
    clearFilters();
    setSelection(["sale", "new"].includes(value) ? value : "trending");
    scrollToProducts();
  };
  const search = (event) => {
    event.preventDefault();
    const category = selectedCategory;
    const term = draftQuery.trim();
    clearFilters();
    setSelectedCategory(category);
    setQuery(term);
    setDraftQuery(term);
    setVisibleCount(12);
    scrollToProducts();
  };
  const addToCart = (product) => {
    try {
      const stored = getStoredCart();
      const cart = Array.isArray(stored) ? stored : [];
      const existing = cart.find(
        (item) => String(item.id) === String(product.id),
      );
      const quantity = Math.max(0, Number(existing?.quantity) || 0) + 1;
      if (
        product.stockQuantity != null &&
        quantity > Number(product.stockQuantity)
      ) {
        setNotice({
          id: "",
          message: `All available ${product.name} are already in your cart.`,
        });
        return;
      }
      const item = {
        ...product,
        shop: productShop(product),
        price: priceOf(product),
        image: getProductImage(product),
        quantity,
      };
      saveCart(
        existing
          ? cart.map((entry) =>
            String(entry.id) === String(product.id) ? item : entry,
          )
          : [...cart, item],
      );
      setNotice({
        id: String(product.id),
        message: `${product.name} added to your cart.`,
      });
    } catch {
      setNotice({
        id: "",
        message: "Your cart could not be saved. Please try again.",
      });
    }
  };

  return (
    <main className="e-home-page" id="eh-top">
      <a className="eh-skip-link" href="#eh-products">
        Skip to products
      </a>
      <div className="eh-container">
        {/* <div className="eh-market-search">
          <div className="eh-market-label">
            <Icon name="shop" size={19} />
            <span>YOUR EVERYDAY MARKETPLACE</span>
          </div>
          <form className="eh-search-panel" role="search" onSubmit={search}>
            <label className="eh-sr-only" htmlFor="eh-query">
              Search products, shops and categories
            </label>
            <Icon name="search" size={19} />
            <input
              id="eh-query"
              type="search"
              placeholder="Search products, shops and more…"
              value={draftQuery}
              onChange={(event) => setDraftQuery(event.target.value)}
            />
            {productCategories.length > 1 && (
              <select
                aria-label="Search in category"
                value={selectedCategory}
                onChange={(event) => {
                  setSelectedCategory(event.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                <option value="">All categories</option>
                {productCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
            <button type="submit" className="eh-search-button">
              Search <Icon name="arrow" size={16} />
            </button>
          </form>
          <div className="eh-mobile-shortcuts">
            <Link href="/saved" aria-label="Saved items">
              <Icon name="spark" />
            </Link>
            <Link href="/cart" aria-label="View your cart">
              <Icon name="bag" />
            </Link>
          </div>
        </div> */}

        <section className="eh-hero" aria-labelledby="eh-hero-title">
          <StoreImage
            src={hero.imageUrl}
            alt={hero.imageAlt}
            sizes="(max-width: 700px) 100vw, 94vw"
            preload
            className="eh-hero-background"
          />
          <div className="eh-hero-copy">
            <span className="eh-hero-eyebrow">{hero.eyebrow}</span>
            <h1 id="eh-hero-title">{hero.title}</h1>
            <p>{hero.description}</p>
            <div className="eh-hero-actions">
              <Link
                className="eh-button"
                href={internalHref(hero.primaryAction?.href)}
              >
                {hero.primaryAction?.label || "Shop now"}
                <Icon size={16} />
              </Link>
              <Link
                className="eh-button eh-button-secondary"
                href={internalHref(hero.secondaryAction?.href)}
              >
                {hero.secondaryAction?.label || "Explore collections"}
              </Link>
            </div>
            {/* <div className="eh-hero-highlights">
              {highlights.map((benefit, index) => (
                <span key={index}>
                  <Icon name={benefit.icon} size={15} />
                  {benefit.title}
                </span>
              ))}
            </div> */}
          </div>
          <div
            className="eh-floating-products"
            aria-label="Featured product discoveries"
          >
            {heroProducts.map((product, index) => (
              <HeroProduct key={product.id} product={product} index={index} />
            ))}
          </div>
        </section>

        <div
          className="eh-service-strip"
          aria-label="The SocialCart experience"
        >
          {benefits.map((benefit, index) => (
            <Benefit benefit={benefit} key={index} />
          ))}
        </div>

        
        {/* <section
          className="eh-categories"
          id="eh-categories"
          aria-labelledby="eh-category-title"
        >
          <div className="eh-section-heading">
            <h2 id="eh-category-title">Shop by category</h2>
            <Link className="eh-view-all" href="/shop">
              View all categories <Icon size={15} />
            </Link>
          </div>
          {collections.length ? (
            <div className="eh-category-list">
              {collections.slice(0, 6).map((category) => (
                <Link
                  className="eh-category"
                  href={categoryHref(category.id)}
                  key={category.id}
                >
                  <div
                    className={`eh-category-photo${category.portrait ? ` eh-portrait-${category.portrait}` : ""}`}
                  >
                    <StoreImage
                      src={category.imageUrl}
                      alt={category.name}
                      sizes="(max-width: 600px) 42vw, 16vw"
                    />
                  </div>
                  <div className="eh-category-caption">
                    <div>
                      <h3>{category.name}</h3>
                      <span>Shop now</span>
                    </div>
                    <Icon size={16} />
                  </div>
                </Link>
              ))}
            </div>
          ) : state === "loading" ? (
            <div
              className="eh-category-list"
              role="status"
              aria-label="Loading categories"
            >
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div className="eh-category" key={index} aria-hidden="true">
                  <div className="eh-category-photo eh-skeleton" />
                  <div className="eh-skeleton eh-skeleton-line" />
                </div>
              ))}
            </div>
          ) : (
            <Link className="eh-category-empty" href="/shop">
              Explore all collections <Icon />
            </Link>
          )}
        </section> */}

        

        {subcategoryCollections.length > 0 && (
          <section
            className="eh-subcategory-section"
            id="eh-subcategories"
            aria-labelledby="eh-subcategory-title"
          >
            <div className="eh-section-heading">
              <h2 id="eh-subcategory-title">More ways to find your style</h2>
              <Link className="eh-view-all" href="/shop">
                Explore all <Icon size={15} />
              </Link>
            </div>
            <div className="eh-subcategory-collections">
              {subcategoryCollections.map((group) => (
                <article className="eh-subcategory-card" key={group.id}>
                  <div className="eh-subcategory-heading">
                    <div>
                      <span>{group.rootName}</span>
                      <h3>
                        <Link href={categoryHref(group.id)}>{group.name}</Link>
                      </h3>
                    </div>
                    <Link
                      className="eh-subcategory-visit"
                      href={categoryHref(group.id)}
                      aria-label={`Shop all ${group.name}`}
                    >
                      <Icon size={20} />
                    </Link>
                  </div>
                  <div className="eh-subcategory-grid">
                    {group.categories.map((category) => (
                      <Link
                        className="eh-subcategory-tile"
                        href={categoryHref(category.id)}
                        key={category.id}
                        aria-label={`Shop ${group.name} ${category.name}`}
                      >
                        <span className="eh-subcategory-photo">
                          <StoreImage
                            src={category.imageUrl}
                            alt=""
                            sizes="(max-width: 600px) 42vw, (max-width: 1000px) 21vw, 14vw"
                          />
                        </span>
                        <span className="eh-subcategory-label">{category.name}</span>
                      </Link>
                    ))}
                    {group.categories.length % 2 !== 0 && (
                      <Link
                        className="eh-subcategory-all"
                        href={categoryHref(group.id)}
                      >
                        <span className="eh-subcategory-all-art">
                          <span>The whole collection</span>
                          <strong>
                            Find your<br />next favorite.
                          </strong>
                          <Icon size={25} />
                        </span>
                        <span className="eh-subcategory-label">Shop all {group.name}</span>
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {!query && recommended.products.length > 0 && (
          <section
            className="eh-products-section eh-recommended-section"
            aria-labelledby="eh-recommended-title"
          >
            <div className="eh-section-heading">
              <h2 id="eh-recommended-title">
                {recommended.personal ? "Picked for you" : "Trending now"}
              </h2>
            </div>
            <div className="eh-product-grid">
              {recommended.products.map((product) => (
                <ProductCard
                  key={`rec-${product.id}`}
                  product={product}
                  onAdd={addToCart}
                  onShop={exploreShop}
                  added={notice.id === String(product.id)}
                />
              ))}
            </div>
          </section>
        )}

        <section
          className="eh-products-section"
          id="eh-products"
          aria-labelledby="eh-products-title"
        >
          <div className="eh-section-heading">
            <div>
              <h2 id="eh-products-title">
                {query
                  ? "Your search results"
                  : activeVendor
                    ? `From ${activeVendor.name}`
                    : selection === "new"
                      ? "New arrivals"
                      : selection === "sale"
                        ? "Deals worth discovering"
                        : "Discover more products"}
              </h2>
              {query && <p>Finds for “{query}”</p>}
            </div>
            <Link href="/shop" className="eh-view-all">
              View all products <Icon size={15} />
            </Link>
          </div>
          <div className="eh-product-controls">
            <div
              className="eh-tabs"
              role="group"
              aria-label="Product selection"
            >
              {[
                { id: "new", label: "New arrivals" },
                { id: "trending", label: "For you" },
                { id: "sale", label: "On sale" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={selection === tab.id}
                  className={selection === tab.id ? "is-active" : ""}
                  onClick={() => {
                    setSelection(tab.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="eh-filter-selects">
              {productCategories.length > 1 && (
                <select
                  aria-label="Filter products by category"
                  value={selectedCategory}
                  onChange={(event) => {
                    setSelectedCategory(event.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                >
                  <option value="">All categories</option>
                  {productCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
              {vendors.length > 0 && (
                <select
                  aria-label="Filter products by shop"
                  value={selectedShop}
                  onChange={(event) => {
                    setSelectedShop(event.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                >
                  <option value="">All shops</option>
                  {vendors.map((shop) => (
                    <option key={shop.key} value={shop.key}>
                      {shop.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          {(query || selectedCategory || selectedShop) && (
            <div className="eh-filter-summary">
              <span>
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "find" : "finds"}
                {activeVendor ? ` from ${activeVendor.name}` : ""}
              </span>
              <button type="button" onClick={clearFilters}>
                Clear filters <Icon name="close" size={13} />
              </button>
            </div>
          )}
          {state === "loading" ? (
            <ProductSkeletons />
          ) : state === "error" ? (
            <div className="eh-empty" role="status">
              <Icon name="bag" size={30} />
              <h3>A little pause in discovery.</h3>
              <p>We couldn’t load the products. Try again in a moment.</p>
              <button
                type="button"
                className="eh-button"
                onClick={() => {
                  setState("loading");
                  setVersion((value) => value + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : filteredProducts.length ? (
            <div className="eh-product-grid">
              {filteredProducts.slice(0, visibleCount).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={addToCart}
                  onShop={exploreShop}
                  added={notice.id === String(product.id)}
                />
              ))}
            </div>
          ) : (
            <div className="eh-empty">
              <h3>
                {selection === "sale"
                  ? "More good things are on their way."
                  : "No finds just yet."}
              </h3>
              <p>
                {selection === "sale"
                  ? "There are no offers in this selection right now."
                  : "Try a different search or come back for new arrivals."}
              </p>
              {products.length > 0 && (
                <button
                  type="button"
                  className="eh-button eh-button-secondary"
                  onClick={clearFilters}
                >
                  Explore all products
                </button>
              )}
            </div>
          )}
          {/* {state === "ready" && filteredProducts.length > visibleCount && (
            <div className="eh-load-more">
              <button
                className="eh-button eh-button-secondary"
                type="button"
                onClick={() => setVisibleCount((count) => count + 12)}
              >
                Discover more <Icon size={16} />
              </button>
              <span>
                Showing {Math.min(visibleCount, filteredProducts.length)} of{" "}
                {filteredProducts.length} products
              </span>
            </div>
          )} */}
        </section>

        {featuredProducts.length > 0 && (
          <section
            className="eh-featured-section"
            aria-labelledby="eh-featured-title"
          >
            <div className="eh-section-heading">
              <h2 id="eh-featured-title">
                {bestSellers.length ? "Best sellers" : "Featured products"}
              </h2>
              <Link className="eh-view-all" href="/shop">
                Explore all products <Icon size={15} />
              </Link>
            </div>
            <div className="eh-featured-grid">
              {featuredProducts.map((product) => (
                <FeaturedProduct
                  key={product.id}
                  product={product}
                  bestSeller={bestSellers.length > 0}
                  onAdd={addToCart}
                  added={notice.id === String(product.id)}
                />
              ))}
            </div>
          </section>
        )}

        <section
          className="eh-promotions"
          id="eh-deals"
          aria-label="Offers and new collections"
        >
          {promotions.map((promotion, index) => (
            <article
              className={`eh-promotion eh-promotion-${promotion.theme === "dark" || (index === 1 && !promotion.theme) ? "dark" : "orange"}`}
              key={promotion.id || index}
            >
              <StoreImage
                src={promotion.imageUrl}
                alt={promotion.imageAlt || "Featured collection"}
                sizes="(max-width: 700px) 94vw, 46vw"
              />
              <div className="eh-promotion-copy">
                <span>{promotion.eyebrow}</span>
                <h2>{promotion.title}</h2>
                {promotion.description && <p>{promotion.description}</p>}
                {promotion.endsAt && (
                  <OfferCountdown endsAt={promotion.endsAt} />
                )}
                {promotion.href ? (
                  <Link
                    className="eh-button"
                    href={internalHref(promotion.href)}
                  >
                    {promotion.ctaLabel || "Explore now"}
                  </Link>
                ) : (
                  <button
                    className="eh-button"
                    type="button"
                    onClick={() => chooseCollection(promotion.action)}
                  >
                    {promotion.ctaLabel || "Explore now"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>

        <section
          className="eh-shops-section"
          id="eh-shops"
          aria-labelledby="eh-shops-title"
        >
          <div className="eh-section-heading">
            <div>
              <h2 id="eh-shops-title">
                Discover the shops behind your favorites
              </h2>
              <p>Different shops. More possibilities. All on SocialCart.</p>
            </div>
            <Link className="eh-view-all" href="/following">
              Shops you follow <Icon size={15} />
            </Link>
          </div>
          <div className="eh-shops-grid">
            {vendors.slice(0, 3).map((shop) => (
              <ShopCard key={shop.key} shop={shop} onExplore={exploreShop} />
            ))}
            <div className="eh-seller-card">
              <span>
                <Icon name="shop" size={25} />
              </span>
              <h3>Your shop. A bigger stage.</h3>
              <p>
                Bring your products and your story to the SocialCart community.
              </p>
              <Link href="/authentication/shopregister" className="eh-view-all">
                Become a seller <Icon size={16} />
              </Link>
            </div>
          </div>
        </section>

        
        
      </div>
      <div
        className={`eh-toast${notice.message ? " is-visible" : ""}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {notice.message && (
          <>
            <Icon name={notice.id ? "check" : "bag"} />
            <span>{notice.message}</span>
            {notice.id && (
              <Link href="/cart">
                View cart <Icon size={14} />
              </Link>
            )}
          </>
        )}
      </div>
    </main>
  );
}

/*
API CONTRACTS — BACKEND IMPLEMENTATION GUIDE

EXISTING ENDPOINTS USED:
GET /api/product -> { "products": [...] } or a bare array.
GET /api/categories -> [{ "id": 1, "name": "Fashion", "parentId": null }]
GET /api/categories/{id}/subcategories -> [{ "id": 2, "name": "Men", "parentId": 1 }]
GET /api/shops -> { "shops": [...] }, { "content": [...] }, or a bare array.
The existing JWT is attached by apiRequest. If /api/shops requires login, guest
shop cards are derived from actual product sellers. Never guess a username from
a display name. Optional shopId/shopUsername on products enable direct links.

Product JSON (existing fields; optional fields marked below):
{
  "id": 32,
  "name": "Peach Rose Saree",
  "shop": "ShopFlare",
  "category": "Sarees",
  "categoryId": 23,
  "price": 2154.00,
  "discountPrice": 1999.00,
  "image": "https://example.com/product.jpg",
  "rating": 4.8,
  "reviewCount": 128,
  "stockQuantity": 14,
  "status": "ACTIVE",
  "shopId": 7,
  "shopUsername": "shopflare",
  "createdAt": "2026-11-16T08:00:00Z"
}
image also supports base64 data URIs; images/imageUrls are supported by the
existing catalog helper. reviewCount, shopId, shopUsername and createdAt are
optional. New arrivals falls back to descending IDs when dates are unavailable.
Currency follows the existing USD storefront. Cart uses the same localStorage
and cart-change event as the product page/navbar, with effective prices and stock
validation. Search/filtering operates on the loaded catalog.

NEW ENDPOINT TO IMPLEMENT: GET /api/storefront/home (public, no JWT required)
This frontend already calls the endpoint. Return the following JSON structure.
All sections are optional; absent sections use local campaign artwork and the
existing product/category/shop APIs. 404/network failures do not block shopping.
Do not add a Next.js mock route; implement this in the Spring backend.

{
  "hero": {
    "eyebrow": "NEW COLLECTION",
    "title": "Discover products\nyou'll love.",
    "description": "Discover premium products from independent shops.",
    "imageUrl": "https://your-cdn.com/storefront/hero.webp",
    "imageAlt": "A woman in white loungewear in an orange sculptural chair",
    "primaryAction": { "label": "Shop now", "href": "/shop" },
    "secondaryAction": { "label": "View collection", "href": "/shop" }
  },
  "heroHighlights": [
    { "icon": "truck", "title": "Free shipping", "description": "On eligible orders over $50" },
    { "icon": "returns", "title": "Easy returns", "description": "See each shop’s return policy" },
    { "icon": "tracking", "title": "Order tracking", "description": "Every update in one place" }
  ],
  "categories": [
    { "id": 2, "name": "Men", "imageUrl": "https://your-cdn.com/categories/men.webp", "productCount": 120 },
    { "id": 3, "name": "Women", "imageUrl": "https://your-cdn.com/categories/women.webp", "productCount": 150 }
  ],
  "promotions": [
    {
      "id": "sale",
      "eyebrow": "SEASONAL OFFERS",
      "title": "Up to 50%\noff",
      "description": "On selected products",
      "imageUrl": "https://your-cdn.com/storefront/orange-sneaker.webp",
      "imageAlt": "White sneaker on an orange backdrop",
      "ctaLabel": "Shop now",
      "action": "sale",
      "theme": "orange",
      "endsAt": "2026-12-01T18:00:00Z"
    },
    {
      "id": "new",
      "eyebrow": "NEW ARRIVALS",
      "title": "Discover the\nlatest trends",
      "imageUrl": "https://your-cdn.com/storefront/new-collection.webp",
      "imageAlt": "Athletic collection in a black and orange studio",
      "ctaLabel": "Explore now",
      "action": "new",
      "theme": "dark"
    }
  ],
  "featuredProductIds": [32, 35, 36, 38, 39],
  "heroProductIds": [32, 35, 36, 38],
  "bestSellerProductIds": [32, 35, 36],
  "shops": [
    { "id": 7, "shopname": "ShopFlare", "username": "shopflare", "logoUrl": "https://your-cdn.com/shop-logo.webp", "description": "Everyday style, thoughtfully chosen." }
  ],
  "benefits": [
    { "icon": "truck", "title": "Delivery options", "description": "See details at checkout" },
    { "icon": "support", "title": "Shop support", "description": "Connect with your sellers" },
    { "icon": "tracking", "title": "Track your orders", "description": "Every update in one place" },
    { "icon": "shop", "title": "Independent brands", "description": "Many shops. One destination." }
  ],
  "brands": [
    { "name": "ShopFlare", "href": "/shops/shopflare" }
  ]
}

Use real category/product IDs and shop usernames. productCount must be calculated
from active listings. Include only actual partner brands and accurate service
claims. Supported benefit icons: truck, support, tracking, returns, payment, shop,
spark. A promotion can use action "sale"/"new"/"trending" to filter the on-page
catalog, or href "/shop?categoryId=23" for a dedicated collection. CTA hrefs must
be internal paths. Existing product prices determine sale badges and cart totals;
editorial promotion copy never changes prices or applies a coupon.
heroProductIds supplies the four real floating hero cards. bestSellerProductIds
must come from actual order/sales data; without it, the section is labeled
Featured products. endsAt is optional: only an actual backend campaign deadline
enables a countdown. No countdown is invented when this field is absent.
The original shared project navbar and its CSS are preserved on every route.
*/
