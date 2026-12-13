"use client";

import Link from "next/link";
import { ItemImage, formatMoney } from "../orders/orderUi";
import { accountHref, formatCount, getMonthlyOrderSummary } from "./dashboardData";
import { getShopImage } from "../lib/catalog";
import useDashboardData from "./useDashboardData";
import {
  AccountDetails, DashboardIcon, DashboardLayout, DashboardSection,
  QuickActions, ResourceContent, SectionMessage, SessionExpired, StatGrid,
} from "./dashboardUi";

const sellerActions = [
  { href: "/seller/ai", icon: "grid", title: "AI Business Copilot", copy: "Ask about inventory, sales and orders." },
  { href: "/seller/orders", icon: "package", title: "Customer orders", copy: "Process and update fulfillment states." },
  { href: accountHref("/authentication/shop/product"), icon: "plus", title: "Add product", copy: "Publish a new listing to your catalog." },
  { href: accountHref("/seller"), icon: "grid", title: "Inventory & analytics", copy: "Track sales and product performance." },
  { href: accountHref("/authentication/shop/profile"), icon: "shop", title: "Shop settings", copy: "Update business info, address, and logo." },
];

function ProductManagement({ products }) {
  return (
    <DashboardSection title="Product listings" icon="grid"
      description="Quick preview of items in your store."
      action={{ href: accountHref("/seller"), label: "Manage all products" }}>
      {products.length > 0 ? (
        <div className="profile-seller-products">
          {products.slice(0, 6).map((product, index) => (
            <div className="profile-mini-product" key={product.id ?? index}>
              <ItemImage item={product} />
              <span>
                <strong>{product.name || "Product"}</strong>
                <small>
                  {formatMoney(product.discountPrice ?? product.price)}
                  {product.stockQuantity != null && <> · {product.stockQuantity} in stock</>}
                  {product.hidden ? <> · Hidden by admin</> : Number(product.stockQuantity) <= 0 ? <> · Out of stock</> : null}
                </small>
              </span>
              {product.id != null && (
                <Link className="profile-text-link"
                  href={accountHref("/authentication/shop/product?id=" + encodeURIComponent(product.id))}>
                  Edit<DashboardIcon name="arrow" size={14} />
                </Link>
              )}
            </div>
          ))}
        </div>
      ) : (
        <SectionMessage icon="grid" title="No products listed yet"
          href={accountHref("/authentication/shop/product")} action="Create first product">
          Add your first product listing to start selling to customers.
        </SectionMessage>
      )}
    </DashboardSection>
  );
}

function ShopDetails({ resource, onRetry }) {
  const shop = resource.data || {};
  return (
    <DashboardSection title="Shop profile" icon="shop" className="profile-shop-card">
      <ResourceContent resource={resource} label="your shop details" onRetry={onRetry}>
        <div className="profile-shop-details">
          {getShopImage(shop) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="profile-shop-image" src={getShopImage(shop)} alt="" />
          )}
          <strong>{shop.shopname || shop.shopName || "Your shop"}</strong>
          <p>{shop.description || "Add a friendly description to let buyers know about your brand."}</p>
          {shop.address && <p>📍 {shop.address}{shop.city && <>, {shop.city}</>}</p>}
          {shop.phone && <p>📞 {shop.phone}</p>}
          {shop.email && <p>✉️ {shop.email}</p>}
          <Link href={accountHref("/authentication/shop/profile")}
            className="profile-button profile-button-outline profile-full-width">
            Edit shop settings<DashboardIcon name="arrow" size={15} />
          </Link>
        </div>
      </ResourceContent>
    </DashboardSection>
  );
}

function ShopChecklist({ resource, onRetry }) {
  const shop = resource.data || {};
  const details = [
    { label: "Shop name", complete: Boolean(shop.shopname || shop.shopName) },
    { label: "Shop description", complete: Boolean(shop.description) },
    { label: "Store location / address", complete: Boolean(shop.address) },
    { label: "Contact information", complete: Boolean(shop.phone || shop.email) },
  ];
  const complete = details.filter((detail) => detail.complete).length;
  const percentage = Math.round((complete / details.length) * 100);

  return (
    <DashboardSection title="Store setup" icon="check">
      <ResourceContent resource={resource} label="your shop checklist" onRetry={onRetry}>
        <div className="profile-checklist-heading">
          <span>{complete} of {details.length} details configured</span>
          <strong>{percentage}%</strong>
        </div>
        <progress className="profile-completion" value={complete} max={details.length}
          aria-label="Shop details completion" />
        <ul className="profile-shop-checklist">
          {details.map((detail) => (
            <li key={detail.label}>
              <span className={detail.complete ? "is-complete" : ""}>
                <DashboardIcon name={detail.complete ? "check" : "clock"} size={14} />
              </span>
              <strong>{detail.label}</strong>
              <small>{detail.complete ? "Completed" : "Pending"}</small>
            </li>
          ))}
        </ul>
      </ResourceContent>
    </DashboardSection>
  );
}

export default function SellerDashboard({ identity }) {
  const { resources, reload, refresh, setResourceData, isLoading, updatedAt, sessionExpired } = useDashboardData("seller");
  const shop = resources.shop.data || {};
  const seller = resources.seller.data || {};
  const shopName = shop.shopname || shop.shopName || "Your shop";

  const monthly = getMonthlyOrderSummary(resources.orders.data);
  const products = resources.products.data || [];
  const orderList = resources.orders.data || [];
  const totalOrders = seller.orders ?? seller.totalOrders
    ?? (Array.isArray(orderList) ? orderList.length : null);
  const totalRevenueFromOrders = Array.isArray(orderList)
    ? orderList.reduce((sum, order) => {
        const status = String(order.status || "").toUpperCase();
        if (["CANCELLED", "CANCELED", "FAILED", "RETURNED", "REFUNDED"].includes(status)) return sum;
        const amount = order.total ?? order.sellerTotal ?? order.subtotal ?? order.amount;
        return amount != null && amount !== "" && Number.isFinite(Number(amount))
          ? sum + Number(amount)
          : sum;
      }, 0)
    : null;
  const totalRevenue = seller.sales ?? seller.totalSales ?? seller.revenue ?? totalRevenueFromOrders;

  const stats = [
    { label: "Total revenue", value: formatMoney(totalRevenue), resource: resources.seller.status === "ready" ? resources.seller : resources.orders, icon: "wallet", tone: "blue", href: accountHref("/seller") },
    { label: "Total orders", value: formatCount(totalOrders), resource: resources.orders, icon: "package", tone: "green", href: "/seller/orders" },
    { label: "This month orders", value: formatCount(monthly.count), resource: resources.orders, icon: "bag", tone: "amber", href: "/seller/orders" },
    { label: "This month revenue", value: formatMoney(monthly.revenue), resource: resources.orders, icon: "wallet", tone: "rose", href: "/seller/orders" },
    { label: "Shop followers", value: formatCount(resources.followers.data?.followersCount), resource: resources.followers, icon: "people", tone: "green", href: shop.username ? `/shops/${encodeURIComponent(shop.username)}` : accountHref("/seller") },
  ];

  if (sessionExpired) return <SessionExpired />;

  return (
    <DashboardLayout role="seller" title="Merchant Console"
      eyebrow={`Welcome ${shopName}`}
      description="Manage your shop profile, catalog listings, and store configuration."
      onRefresh={refresh} isLoading={isLoading} updatedAt={updatedAt}>
      {shop.status && shop.status !== "APPROVED" && (
        <p className="profile-resource-error" role="status">
          Your shop is {String(shop.status).toLowerCase()}; products stay hidden from the marketplace until it is approved.
          {shop.statusReason && <> Reason: {shop.statusReason}</>}
        </p>
      )}
      <StatGrid stats={stats} />

      <div className="profile-dashboard-layout">
        <div className="profile-content">
          <ProductManagement products={products} />
          <DashboardSection title="Seller shortcuts" icon="grid" description="Quick access to store administration tools.">
            <QuickActions actions={sellerActions} />
          </DashboardSection>
          <AccountDetails seller identity={identity} resource={resources.account}
            onRetry={() => reload("account")}
            onSaved={(account) => setResourceData("account", { ...resources.account.data, ...account })} />
        </div>
        <aside className="profile-dashboard-rail" aria-label="Your shop information">
          <ShopDetails resource={resources.shop} onRetry={() => reload("shop")} />
          <ShopChecklist resource={resources.shop} onRetry={() => reload("shop")} />
        </aside>
      </div>
    </DashboardLayout>
  );
}
