"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import useAccountSession from "../components/account/useAccountSession";
import useShopFollow from "../lib/useShopFollow";
import {
  FOLLOW_CHANGE_EVENT,
  getFollowedShops,
  getShopUsername,
} from "../lib/shopFollows";
import styles from "./following.module.css";

function Icon({ name, size = 20, className = "" }) {
  const paths = {
    shop: (
      <>
        <path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6" />
      </>
    ),
    heart: (
      <path d="M20.5 4.5a5 5 0 0 0-7 0L12 6l-1.5-1.5a5 5 0 0 0-7 7L12 20l8.5-8.5a5 5 0 0 0 0-7Z" />
    ),
    people: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 5a5 5 0 0 1 3 4v2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    sparkle: (
      <>
        <path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Z" />
        <path d="M20 2v4M18 4h4" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    chevron: <path d="m8 10 4 4 4-4" />,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function ShopImage({ src, sizes, className }) {
  const [failedSource, setFailedSource] = useState(null);
  if (!src || failedSource === src) return null;
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      unoptimized
      className={className}
      onError={() => setFailedSource(src)}
    />
  );
}

function FollowedShop({ shop }) {
  const username = getShopUsername(shop);
  const name = shop.shopName || shop.shopname || username;
  const href = `/shops/${encodeURIComponent(username)}`;
  const follow = useShopFollow(username);
  const following = follow.status === "loading" || follow.following;
  const count = follow.followersCount ?? shop.followersCount ?? 0;
  const label =
    follow.status === "updating"
      ? "Updating…"
      : follow.status === "error"
        ? "Retry"
        : following
          ? "Following"
          : "Follow";

  return (
    <article className={styles.shopRow}>
      <Link
        href={href}
        className={styles.shopAvatar}
        aria-label={`Visit ${name}`}
      >
        <span aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        <ShopImage
          src={shop.logoUrl}
          sizes="48px"
          className={styles.logoImage}
        />
      </Link>
      <div className={styles.shopInfo}>
        <Link href={href} className={styles.shopIdentity}>
          <h3 title={name}>{name}</h3>
          {shop.verified && (
            <span className={styles.verified} aria-label="Verified shop">
              <Icon name="check" size={10} />
            </span>
          )}
        </Link>
        <div className={styles.shopMeta}>
          <Link href={href} className={styles.shopHandle}>
            @{username}
          </Link>
          {shop.categoryName && (
            <>
              <span className={styles.metaDivider} aria-hidden="true">
                ·
              </span>
              <span>{shop.categoryName}</span>
            </>
          )}
        </div>
        <p className={styles.shopStats}>
          {shop.productsCount != null
            ? `${Number(shop.productsCount).toLocaleString("en")} Products`
            : `${Number(count).toLocaleString("en")} ${Number(count) === 1 ? "follower" : "followers"}`}
          {shop.postsCount != null && (
            <>
              {" "}
              <span aria-hidden="true">·</span>{" "}
              {Number(shop.postsCount).toLocaleString("en")} Posts
            </>
          )}
        </p>
      </div>
      <div className={styles.shopActions}>
        <Link href={href} className={styles.visitLink}>
          Visit shop
        </Link>
        <button
          type="button"
          className={`${styles.followButton}${following ? ` ${styles.isFollowing}` : ""}`}
          disabled={follow.busy}
          aria-pressed={following}
          aria-label={`${label} ${name}${following && !follow.busy && follow.status !== "error" ? "; activate to unfollow" : ""}`}
          title={following ? `Unfollow ${name}` : `Follow ${name}`}
          onClick={follow.toggle}
        >
          <Icon
            name={
              follow.status === "updating" || follow.status === "error"
                ? "refresh"
                : following
                  ? "check"
                  : "plus"
            }
            size={15}
            className={follow.status === "updating" ? styles.spinning : ""}
          />
          <span className={styles.followText}>
            <span className={styles.followLabel}>{label}</span>
            {following && !follow.busy && follow.status !== "error" && (
              <span className={styles.unfollowLabel} aria-hidden="true">
                Unfollow
              </span>
            )}
          </span>
        </button>
      </div>
      {follow.error && (
        <p className={styles.followError} role="alert">
          {follow.error}
        </p>
      )}
    </article>
  );
}

function LoadingShops() {
  return (
    <div className={styles.shopList} role="status" aria-busy="true">
      <span className={styles.srOnly}>Loading your followed shops…</span>
      {[0, 1, 2, 3].map((index) => (
        <div className={styles.skeletonRow} key={index} aria-hidden="true">
          <span className={styles.skeletonAvatar} />
          <div className={styles.skeletonBody}>
            <span className={styles.skeletonLine} />
            <span className={styles.skeletonLine} />
          </div>
          <span className={styles.skeletonAction} />
        </div>
      ))}
    </div>
  );
}

function CollectionState({ kind, error, onRetry }) {
  const anonymous = kind === "anonymous";
  const failed = kind === "error";

  return (
    <div className={styles.collectionState} role={failed ? "alert" : undefined}>
      <div className={styles.stateArtwork} aria-hidden="true">
        <span className={styles.stateTileBack}>
          <Icon name="heart" size={25} />
        </span>
        <span className={styles.stateTile}>
          <Icon
            name={failed ? "refresh" : anonymous ? "lock" : "shop"}
            size={36}
          />
        </span>
        <span className={styles.stateSparkle}>
          <Icon name="sparkle" size={22} />
        </span>
      </div>
      <p className={styles.stateEyebrow}>
        {failed ? "Let’s try that again" : "A space for your favorites"}
      </p>
      <h3>
        {failed
          ? "Your shops couldn’t load."
          : anonymous
            ? "Your good taste belongs here."
            : "Every circle starts with a shop."}
      </h3>
      <p className={styles.stateDescription}>
       
      </p>
      {failed ? (
        <button
          type="button"
          className={styles.primaryButton}
          onClick={onRetry}
        >
          <Icon name="refresh" size={17} />
          Try again
        </button>
      ) : (
        <Link
          href={anonymous ? "/authentication/login" : "/shop"}
          className={styles.primaryButton}
        >
          <Icon name={anonymous ? "lock" : "shop"} size={17} />
          {anonymous ? "Log in to your account" : "Find your first shop"}
        </Link>
      )}
      {anonymous && (
        <p className={styles.signupPrompt}>
          New around here?{" "}
          <Link href="/authentication/signup">Create an account</Link>
        </p>
      )}
    </div>
  );
}

function FollowedShops() {
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("default");
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getFollowedShops({ page, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (page > 0 && !data.content.length) {
          setPage(page - 1);
          return;
        }
        setResource({ status: "ready", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResource({ status: "error", error: error.message });
      });
    return () => controller.abort();
  }, [page, attempt]);

  useEffect(() => {
    const refresh = () => {
      setResource({ status: "loading" });
      setPage(0);
      setAttempt((value) => value + 1);
    };
    window.addEventListener(FOLLOW_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, refresh);
  }, []);

  const changePage = (next) => {
    setQuery("");
    setResource({ status: "loading" });
    setPage(next);
  };
  const retry = () => {
    setResource({ status: "loading" });
    setAttempt((value) => value + 1);
  };
  const keyword = query.trim().toLowerCase();
  const shops =
    resource.data?.content.filter((shop) =>
      [shop.shopName, shop.shopname, getShopUsername(shop)].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(keyword),
      ),
    ) || [];
  if (sort === "name")
    shops.sort((a, b) =>
      (a.shopName || a.shopname || getShopUsername(a)).localeCompare(
        b.shopName || b.shopname || getShopUsername(b),
      ),
    );
  if (sort === "followers")
    shops.sort(
      (a, b) => Number(b.followersCount || 0) - Number(a.followersCount || 0),
    );

  return (
    <CollectionLayout
      count={resource.data?.totalElements}
      pageCount={resource.data?.content.length}
      sort={sort}
      onSort={setSort}
    >
      <h2 id="followed-shops-heading" className={styles.srOnly}>
        Your followed shops
      </h2>
      {resource.status === "loading" ? (
        <LoadingShops />
      ) : resource.status === "error" ? (
        <CollectionState kind="error" error={resource.error} onRetry={retry} />
      ) : !resource.data.content.length ? (
        <CollectionState kind="empty" />
      ) : (
        <>
          <div className={styles.listToolbar}>
            <label className={styles.searchField}>
              <Icon name="search" size={18} />
              <span className={styles.srOnly}>Search shops on this page</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search shops on this page"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear shop search"
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </label>
          </div>
          {shops.length ? (
            <ul className={styles.shopList} aria-label="Followed shops">
              {shops.map((shop) => (
                <li key={shop.shopId ?? getShopUsername(shop)}>
                  <FollowedShop shop={shop} />
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.noResults} role="status">
              <Icon name="search" size={28} />
              <h3>No shops found</h3>
              <p>Try another name or username on this page.</p>
              <button type="button" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          )}
          {resource.data.totalPages > 1 && (
            <nav className={styles.pagination} aria-label="Followed shop pages">
              <button
                type="button"
                className={styles.pageButton}
                disabled={page === 0}
                onClick={() => changePage(page - 1)}
              >
                Previous
              </button>
              <span>
                Page <strong>{page + 1}</strong> of {resource.data.totalPages}
              </span>
              <button
                type="button"
                className={styles.pageButton}
                disabled={
                  resource.data.last || page + 1 >= resource.data.totalPages
                }
                onClick={() => changePage(page + 1)}
              >
                Next
              </button>
            </nav>
          )}
         
        </>
      )}
    </CollectionLayout>
  );
}

// Supply the endpoint's shop array here when recommendations are available.
export function SuggestedShops({ shops = [] }) {
  return (
    <section
      className={styles.suggested}
      aria-labelledby="suggested-shops-heading"
    >
      <div className={styles.sideHeading}>
        <h2 id="suggested-shops-heading">Suggested Shops</h2>
        <Link href="/shop">Explore all</Link>
      </div>
      {shops.length ? (
        <ul className={styles.suggestedList}>
          {shops.map((shop) => (
            <li key={shop.shopId ?? getShopUsername(shop)}>
              <SuggestedShop shop={shop} />
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.suggestedEmpty}>
          <span>
            <Icon name="shop" size={26} />
          </span>
          
          <Link href="/shop">Discover shops</Link>
        </div>
      )}
    </section>
  );
}

function SuggestedShop({ shop }) {
  const username = getShopUsername(shop);
  const follow = useShopFollow(username);
  const name = shop.shopName || shop.shopname || username;
  return (
    <div className={styles.suggestedRow}>
      <Link
        href={`/shops/${encodeURIComponent(username)}`}
        className={styles.suggestedAvatar}
      >
        <span aria-hidden="true">{name.charAt(0)}</span>
        <ShopImage
          src={shop.logoUrl}
          sizes="38px"
          className={styles.logoImage}
        />
        <span className={styles.srOnly}>{name}</span>
      </Link>
      <div className={styles.suggestedInfo}>
        <Link href={`/shops/${encodeURIComponent(username)}`}>{name}</Link>
        <p>{shop.categoryName || `@${username}`}</p>
      </div>
      <button
        type="button"
        className={styles.suggestedFollow}
        disabled={follow.busy}
        aria-pressed={follow.following}
        onClick={follow.toggle}
      >
        <Icon name={follow.following ? "check" : "plus"} size={12} />
        {follow.status === "updating"
          ? "Updating"
          : follow.status === "error"
            ? "Retry"
            : follow.following
              ? "Following"
              : "Follow"}
      </button>
      {follow.error && (
        <p className={styles.followError} role="alert">
          {follow.error}
        </p>
      )}
    </div>
  );
}

function CollectionLayout({
  count,
  pageCount,
  sort = "default",
  onSort,
  children,
}) {
  return (
    <>
      {/* <nav className={styles.tabs} aria-label="Following navigation">
        <span className={styles.activeTab} aria-current="page">
          <Icon name="shop" size={17} />
          Following Shops{count != null && ` (${count.toLocaleString("en")})`}
        </span>
        <Link href="/">
          <Icon name="bell" size={17} />
          Discover updates
        </Link>
      </nav> */}
      <div className={styles.workspace}>
        <section
          className={styles.library}
          aria-labelledby="followed-shops-heading"
        >
          {children}
        </section>
        <aside
          className={styles.sidebar}
          aria-label="Following overview and suggestions"
        >
          <label className={styles.sortControl}>
            <span className={styles.srOnly}>Sort shops on this page</span>
            <select
              value={sort}
              onChange={(event) => onSort?.(event.target.value)}
              disabled={!onSort}
              title="Sort the shops on the current page"
            >
              <option value="default">Sort: Default order</option>
              <option value="name">Sort: Name A–Z</option>
              <option value="followers">Sort: Most followers</option>
            </select>
            <Icon name="chevron" size={16} />
          </label>
          <section className={styles.overview}>
            <h2>
              <Icon name="shop" size={19} />
              Following Overview
            </h2>
            <div className={styles.overviewStats}>
              <div>
                <strong>
                  {count != null ? count.toLocaleString("en") : "—"}
                </strong>
                <span>Following Shops</span>
              </div>
              <div>
                <strong>
                  {pageCount != null ? pageCount.toLocaleString("en") : "—"}
                </strong>
                <span>On this page</span>
              </div>
            </div>
          </section>
          <SuggestedShops />
        </aside>
      </div>
    </>
  );
}

export default function Following({ accountShell = false }) {
  const session = useAccountSession();

  return (
    <main
      className={`${styles.page}${accountShell ? ` ${styles.accountPage}` : ""}`}
    >
      <div className={styles.shell}>
        
        <header className={styles.header}>
          <div>
            <h1>Following</h1>
            <p className={styles.description}>
              Keep up with the shops you love. Find your next favorite.
            </p>
          </div>
          <Link href="/shop" className={styles.browseButton}>
            <Icon name="plus" size={17} />
            Find more favorites
          </Link>
        </header>
        {session.status === "authenticated" ? (
          <FollowedShops key={session.sessionKey} />
        ) : (
          <CollectionLayout>
            <h2 id="followed-shops-heading" className={styles.srOnly}>
              Your followed shops
            </h2>
            {session.status === "loading" ? (
              <LoadingShops />
            ) : (
              <CollectionState kind="anonymous" />
            )}
          </CollectionLayout>
        )}
      </div>
    </main>
  );
}
