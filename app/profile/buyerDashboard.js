"use client";

import Link from "next/link";
import { ItemImage, formatMoney, getOrderStatus } from "../orders/orderUi";
import { accountHref, cartSummary, newestOrders } from "./dashboardData";
import useDashboardData from "./useDashboardData";
import {
  AccountDetails,
  DashboardIcon,
  DashboardSection,
  ResourceContent,
  SectionMessage,
  SessionExpired,
} from "./dashboardUi";
import styles from "./buyerDashboard.module.css";

function Arrow() {
  return (
    <span className={styles.arrow}>
      <DashboardIcon name="arrow" size={19} />
    </span>
  );
}

function Count({ resource, value }) {
  if (resource.status === "loading")
    return <span className={styles.countSkeleton} aria-label="Loading" />;
  return resource.status === "ready"
    ? String(value ?? 0).padStart(2, "0")
    : "—";
}

function WelcomePanel({ name, resources, orders, refresh, isLoading }) {
  const counts = orders.reduce(
    (result, order) => {
      const status = getOrderStatus(order.status);
      if (status.group === "active") result.current += 1;
      else if (status.group === "delivered") result.delivered += 1;
      else if (["RETURNED", "REFUNDED"].includes(status.key))
        result.returned += 1;
      else result.cancelled += 1;
      return result;
    },
    { current: 0, delivered: 0, cancelled: 0, returned: 0 },
  );
  const stats = [
    { label: "Current", value: counts.current, icon: "truck" },
    { label: "Delivered", value: counts.delivered, icon: "check" },
    { label: "Cancelled", value: counts.cancelled, icon: "close" },
    { label: "Returned", value: counts.returned, icon: "back" },
  ];
  return (
    <header className={styles.hero}>
      <div className={styles.heroTop}>
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            {String(name).trim().slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p>Hi, welcome back</p>
            <h1>{name}</h1>
          </div>
        </div>
        <div className={styles.heroTools}>
          <Link href="/search" className={styles.search}>
            <DashboardIcon name="search" size={18} />
            <span>Search in products</span>
          </Link>
          <Link href="/shop" className={styles.shopLink}>
            Go to SocialCart
            <DashboardIcon name="arrow" size={13} />
          </Link>
          <button
            type="button"
            className={styles.refresh}
            onClick={refresh}
            disabled={isLoading}
            aria-label={isLoading ? "Updating dashboard" : "Refresh dashboard"}
            title="Refresh dashboard"
          >
            <DashboardIcon name="refresh" size={17} />
          </button>
        </div>
      </div>
      <div className={styles.heroBottom}>
        <section className={styles.stats} aria-label="Your orders">
          {stats.map((stat) => (
            <Link
              href={accountHref("/orders")}
              key={stat.label}
              className={styles.stat}
            >
              <span>
                <DashboardIcon name={stat.icon} size={18} />
                {stat.label}
              </span>
              <strong>
                <Count resource={resources.orders} value={stat.value} />
              </strong>
            </Link>
          ))}
        </section>
        <Link href="/shop" className={styles.welcomeOffer}>
          <span className={styles.confetti} aria-hidden="true">
            ✧
          </span>
          <span className={styles.coral}>A world of little wonders</span>
          <strong>Just for you.</strong>
          <span className={styles.offerBottom}>
            Find your next favorite
            <Arrow />
          </span>
        </Link>
      </div>
    </header>
  );
}

function CartProducts({ resource, onRetry }) {
  const items = resource.data?.items || [];
  const entries = items.slice(0, 5);
  return (
    <section className={styles.favorites} aria-labelledby="cart-products-title">
      <div className={styles.sectionHeading}>
        <h2 id="cart-products-title">Your cart</h2>
        <Link href={accountHref("/cart")}>
          View all
          <DashboardIcon name="arrow" size={13} />
        </Link>
      </div>
      <ResourceContent
        resource={resource}
        label="your cart products"
        onRetry={onRetry}
      >
        {items.length > 0 ? (
          <>
            <div
              className={entries.length === 5 ? styles.mosaic : styles.cartGrid}
              data-count={entries.length}
            >
              {entries.map((entry, index) => {
                const product = entry.product || entry;
                const id = entry.productId ?? product.id;
                const name =
                  product.name ||
                  entry.productName ||
                  product.productName ||
                  "Cart item";
                const { quantity, subtotal } = cartSummary([entry]);
                const unitPrice = subtotal == null ? null : subtotal / quantity;
                return (
                  <Link
                    key={entry.id ?? id ?? index}
                    className={styles.tile}
                    href={
                      id != null
                        ? accountHref("/shop/product/" + encodeURIComponent(id))
                        : accountHref("/cart")
                    }
                    aria-label={"View " + name + ", quantity " + quantity}
                  >
                    <ItemImage item={entry} />
                    <span
                      className={`${styles.tileCaption} ${styles.cartTileCaption}`}
                    >
                      {name}
                      <small>{formatMoney(unitPrice)}</small>
                    </span>
                    <span
                      className={styles.tileQuantity}
                      aria-label={quantity + " in cart"}
                    >
                      ×{quantity}
                    </span>
                  </Link>
                );
              })}
            </div>
            <p className={styles.favoritesNote}>
              {items.length > 5
                ? `Showing 5 of ${items.length} products in your cart.`
                : "Your picks, ready when you are."}
            </p>
          </>
        ) : (
          <SectionMessage
            icon="bag"
            title="Your cart is empty"
            href={accountHref("/shop")}
            action="Browse products"
          >
            Add a product to see it here.
          </SectionMessage>
        )}
      </ResourceContent>
    </section>
  );
}

function CollectionCard({ resource, onRetry, following }) {
  return (
    <section className={styles.collection} aria-label="Your saved collection">
      <div className={styles.collectionTop}>
        <div className={styles.medallion} aria-hidden="true">
          <div className={styles.flower}>
            {Array.from({ length: 8 }, (_, index) => (
              <i key={index} style={{ "--petal": index }} />
            ))}
            <b />
          </div>
        </div>
        <div className={styles.collectionCount}>
          <strong>
            <Count resource={resource} value={resource.data?.length} />
          </strong>
          <span>saved finds</span>
        </div>
      </div>
      <ResourceContent
        resource={resource}
        label="your collection"
        onRetry={onRetry}
      >
        <strong className={styles.collectionTitle}>
          Your very own treasure trove
        </strong>
        <p>
          Keep the things you love.
          <br />
          Come back when the time is right.
        </p>
      </ResourceContent>
      <div className={styles.collectionBottom}>
        <span>
          {following.status === "ready"
            ? `${following.data.totalElements} shops followed`
            : "Curated by you"}
        </span>
        <Link href={accountHref("/saved")} className={styles.whiteButton}>
          Explore
          <DashboardIcon name="arrow" size={13} />
        </Link>
      </div>
    </section>
  );
}

function BagSpotlight({ resource, onRetry }) {
  const items = resource.data?.items || [];
  const { quantity, subtotal } = cartSummary(items);
  const item = items[0]?.product || items[0];
  const hasItems = resource.status === "ready" && quantity > 0;
  return (
    <section className={styles.bagSpotlight} aria-label="Shopping bag preview">
      <div className={styles.bagPhoto}>
        <ItemImage
          item={
            hasItems
              ? item
              : {
                  name: "A beautifully crafted everyday bag",
                  image:
                    "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=85",
                }
          }
        />
        <span className={styles.photoTag}>
          {hasItems ? "Picked by you" : "Your next obsession"}
        </span>
        <ResourceContent
          resource={resource}
          label="your shopping bag"
          onRetry={onRetry}
        >
          <Link
            href={hasItems ? accountHref("/cart") : "/shop"}
            className={styles.bagCaption}
          >
            <span>
              <small>
                {hasItems
                  ? `${quantity} ${quantity === 1 ? "item" : "items"} in your bag`
                  : "Something you’ll love"}
              </small>
              <strong>
                {hasItems ? formatMoney(subtotal) : "Find it here"}
              </strong>
            </span>
            <Arrow />
          </Link>
        </ResourceContent>
      </div>
      <div className={styles.bagRail} aria-label="Shopping shortcuts">
        <Link href={accountHref("/cart")}>
          <DashboardIcon name="bag" size={23} />
          <span>My bag</span>
        </Link>
        <Link href={accountHref("/following")}>
          <DashboardIcon name="shop" size={23} />
          <span>My shops</span>
        </Link>
        <Link href={accountHref("/orders")}>
          <DashboardIcon name="package" size={23} />
          <span>My orders</span>
        </Link>
      </div>
    </section>
  );
}

function ShoppingIllustration() {
  return (
    <svg
      className={styles.illustration}
      viewBox="0 0 300 220"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m30 33 7-9 4 12-11-3ZM270 152l9-3-3 11-6-8ZM91 13l5-7 3 9-8-2ZM274 34l-5 8M44 155l-6 5M182 33l5 3" />
      <path d="M57 81c-26 5-28 37-5 47l9-16c-12-5-11-13 1-17L57 81ZM47 86l11 4m-17 2 15 5m-18 3 15 5m-14 4 16 4m-11 4 12 5M254 78c24-11 38 14 23 29l-13-11c7-8 4-13-5-9l-5-9Zm5-1 10 8m-3-9 10 8m-3-7 8 8m-2-3 7 8m-4-1 5 7" />
      <path d="M100 202h49m41 0h54" stroke="#b9b7ba" />
      <path
        d="m114 121-6 67-7 10c0 3 16 3 18 0l7-64 4 63c2 3 17 3 18 0l-9-10-3-66"
        fill="#fff"
      />
      <path
        d="m117 70-12 8-11 37 6 3 14-28m20-17 12 11 8 31-6 3-13-28"
        fill="#fff"
      />
      <path d="m115 73-9 50c9 5 23 6 34 1l-7-50" fill="#e5e3e6" />
      <path d="M114 73c4 11 14 13 20 0M100 118l-4 8m4-6 2 5m48-6 5 9m-4-5-2 5" />
      <ellipse cx="125" cy="59" rx="10" ry="13" fill="#fff" />
      <path d="M115 60c-8-19 14-24 20-9l-10-3-2 10-8 2Z" fill="#343337" />
      <path d="M124 61h1m4-1h1m-7 7c3 2 5 1 6 0m-10 4-1 6m12-5 1 4" />
      <path
        d="m194 108 1 81-7 9c0 3 18 3 20 0l7-67 5 58-3 9c2 3 18 3 22 0l-7-10-2-80"
        fill="#e5e3e6"
      />
      <path
        d="m195 59-12 7-13 45 7 3 18-34m34-18 12-18-15-12 4-6 24 16-17 34"
        fill="#fff"
      />
      <path d="m196 59-7 52c15 5 28 5 45-1l-6-48-12-5" fill="#343337" />
      <path
        d="m201 74 4 17m5-20 5 25m6-22 3 18"
        stroke="#fff"
        strokeWidth="2.5"
      />
      <ellipse cx="211" cy="43" rx="11" ry="14" fill="#fff" />
      <path d="M200 42c-12-17 4-25 18-12l7 9-13-2-9-6-3 11Z" fill="#343337" />
      <path d="m204 44 2 1m7 1h1m-8 6 7 1m-8 5-1 6m14-8 1 6M172 115l-4 11m5-8 1 8M229 27l-4-6m5 5 2-6m-79 137 6-8 4 10-10-2ZM70 180l5 4 5-10-10 6Z" />
    </svg>
  );
}

function AdviceCard() {
  return (
    <section className={styles.advice} aria-labelledby="advice-title">
      <div className={styles.adviceCopy}>
        <span className={styles.eyebrow}>Your shopping, all together</span>
        <h2 id="advice-title">Good things are on the way.</h2>
        <p>Keep an eye on your latest finds.</p>
        <Link href={accountHref("/orders")} className={styles.darkButton}>
          Track my orders
          <DashboardIcon name="arrow" size={15} />
        </Link>
      </div>
      <ShoppingIllustration />
    </section>
  );
}

function LastOrderAddress({ orders }) {
  const lastOrder = orders.find(
    (order) => order.shippingAddress?.address || order.address,
  );
  const address = lastOrder?.shippingAddress?.address
    ? lastOrder.shippingAddress
    : lastOrder;
  if (!address) return null;
  return (
    <DashboardSection id="shipping-address" title="Shipping address" icon="pin">
      <address className="profile-delivery-address">
        {address.fullName && <strong>{address.fullName}</strong>}
        <span>{address.address}</span>
        {(address.city || address.postcode) && (
          <span>
            {[address.city, address.postcode].filter(Boolean).join(", ")}
          </span>
        )}
      </address>
    </DashboardSection>
  );
}

export default function BuyerDashboard({ identity }) {
  const { resources, reload, refresh, setResourceData, isLoading, updatedAt, sessionExpired } =
    useDashboardData("buyer");
  const account = resources.account.data || {};
  const orders = newestOrders(resources.orders.data || []);
  const name =
    account.fullName ||
    account.name ||
    account.username ||
    identity.username ||
    "Lovely to see you";
  if (sessionExpired) return <SessionExpired />;
  return (
    <main className={`profile-page profile-buyer-page ${styles.page}`}>
      <div className={styles.shell}>
        <WelcomePanel
          name={name}
          resources={resources}
          orders={orders}
          refresh={refresh}
          isLoading={isLoading}
        />
        <div className={styles.dashboard}>
          <CartProducts
            resource={resources.cart}
            onRetry={() => reload("cart")}
          />
          <CollectionCard
            resource={resources.saved}
            onRetry={() => reload("saved")}
            following={resources.following}
          />
          <BagSpotlight
            resource={resources.cart}
            onRetry={() => reload("cart")}
          />
          <AdviceCard />
        </div>
        <div className={styles.accountDetails}>
          <AccountDetails
            identity={identity}
            resource={resources.account}
            onRetry={() => reload("account")}
            onSaved={(account) => setResourceData("account", { ...resources.account.data, ...account })}
          />
          {resources.orders.status === "ready" && (
            <LastOrderAddress orders={orders} />
          )}
        </div>
        <p className={styles.updated} role="status">
          {isLoading
            ? "Gathering your favorite things…"
            : updatedAt
              ? "Your little corner of SocialCart. All up to date."
              : ""}
        </p>
      </div>
    </main>
  );
}
