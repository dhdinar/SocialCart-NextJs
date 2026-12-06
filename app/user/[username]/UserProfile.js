"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import useAccountSession from "../../components/account/useAccountSession";
import { FOLLOW_CHANGE_EVENT } from "../../lib/shopFollows";
import useShopFollow from "../../lib/useShopFollow";
import { getPublicUser, getUserActivity, userHandle } from "../../lib/userProfile";
import PostCard from "../../social/PostCard";
import styles from "./userProfile.module.css";

function Icon({ name, ...props }) {
  const paths = {
    posts: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    shop: <><path d="m4 3-2 6a4 4 0 0 0 5 3 4 4 0 0 0 5 0 4 4 0 0 0 5 0 4 4 0 0 0 5-3l-2-6H4Z" /><path d="M4 13v8h16v-8M9 21v-6h6v6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
    share: <><rect x="4" y="8" width="16" height="13" rx="2" /><path d="M12 15V2m-4 4 4-4 4 4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    check: <path d="m5 12 4 4L19 6" />,
  };
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}

function ProfileMessage({ title, children, onRetry, icon = "user" }) {
  return <div className={styles.message}>
    <span className={styles.messageIcon}><Icon name={icon} width="28" height="28" /></span>
    <h2>{title}</h2>
    {children}
    {onRetry && <button type="button" className={styles.secondaryButton} onClick={onRetry}>Try again</button>}
  </div>;
}

function FollowedShop({ shop, viewerUsername }) {
  const follow = useShopFollow(shop.username);
  const ownsShop = userHandle(viewerUsername).toLowerCase() === userHandle(shop.username).toLowerCase();
  const href = `/shops/${encodeURIComponent(shop.username)}`;
  return <li className={styles.shopCard}>
    <Link href={href} className={styles.shopIdentity}>
      <span className={styles.shopAvatar}>
        {shop.logoUrl ? <img src={shop.logoUrl} alt="" loading="lazy" /> : <Icon name="shop" width="25" height="25" />}
      </span>
      <span><strong>{shop.shopName || shop.username}{shop.verified && <Icon name="check" aria-label="Verified shop" aria-hidden={undefined} role="img" />}</strong><span>@{shop.username}</span></span>
    </Link>
    <p className={styles.shopDescription}>{shop.description || "Discover this shop on SocialCart."}</p>
    <div className={styles.shopBottom}>
      <span>{(follow.followersCount ?? shop.followersCount ?? 0).toLocaleString()} followers</span>
      {ownsShop ? <Link href={href} className={styles.smallButton}>Your shop</Link> : <button
        type="button"
        className={follow.following ? styles.smallButton : styles.smallPrimary}
        disabled={follow.busy}
        aria-pressed={follow.following}
        aria-label={`${follow.following ? "Unfollow" : "Follow"} ${shop.shopName || shop.username}`}
        onClick={follow.toggle}
      >{follow.status === "updating" ? "Updating..." : follow.status === "error" ? "Retry" : follow.following ? "Following" : "Follow"}</button>}
    </div>
    {follow.error && <p className={styles.error} role="alert">{follow.error}{!follow.authenticated && <> <Link href="/authentication/login">Log in</Link></>}</p>}
  </li>;
}

function Activity({ username, type, isOwn, sessionKey, viewerUsername, onPostDelete }) {
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getUserActivity(username, type, { page, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (page > 0 && !data.content.length) {
          setPage(page - 1);
          return;
        }
        setResource({ status: "ready", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResource({ status: "error", error });
      });
    return () => controller.abort();
  }, [username, type, page, attempt, sessionKey]);

  useEffect(() => {
    if (!isOwn || type !== "following") return;
    const refresh = () => {
      setResource({ status: "loading" });
      setPage(0);
      setAttempt((value) => value + 1);
    };
    window.addEventListener(FOLLOW_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, refresh);
  }, [isOwn, type]);

  const retry = () => { setResource({ status: "loading" }); setAttempt((value) => value + 1); };
  const changePage = (next) => { setResource({ status: "loading" }); setPage(next); };
  const updatePost = (updated) => setResource((current) => ({
    ...current,
    data: { ...current.data, content: current.data.content.map((post) => post.id === updated.id ? updated : post) },
  }));
  const deletePost = () => { onPostDelete(); retry(); };

  if (resource.status === "loading") return <div className={styles.activityLoading} role="status"><span className={styles.spinner} />Loading {type === "posts" ? "posts" : "followed shops"}...</div>;
  if (resource.status === "error") return <div role="alert"><ProfileMessage title={resource.error.status === 401 ? "Your session has expired" : `Could not load ${type === "posts" ? "posts" : "followed shops"}`} onRetry={retry} icon={type === "posts" ? "posts" : "shop"}>
    <p>{resource.error.status === 401 ? "Log in again to continue." : resource.error.message}</p>
    {resource.error.status === 401 && <Link href="/authentication/login" className={styles.primaryButton}>Log in</Link>}
  </ProfileMessage></div>;

  const { content, totalElements, totalPages, last } = resource.data;
  if (!content.length) return <ProfileMessage title={type === "posts" ? "No posts yet" : "No followed shops yet"} icon={type === "posts" ? "posts" : "shop"}>
    <p>{type === "posts" ? (isOwn ? "Share a find, a favorite, or something you love." : `@${username} hasn't shared any posts yet.`) : (isOwn ? "Follow shops you love to build your own collection." : `@${username} isn't following any shops yet.`)}</p>
    {isOwn && <Link href={type === "posts" ? "/post/create" : "/shop"} className={styles.primaryButton}>{type === "posts" ? "Create your first post" : "Discover shops"}</Link>}
  </ProfileMessage>;

  return <>
    <div className={styles.activityHeading}><h2>{type === "posts" ? "Posts" : "Shops they follow"}</h2><span>{totalElements.toLocaleString()} {type === "posts" ? "posts" : "shops"}</span></div>
    {type === "posts" ? <div className={`post-list ${styles.posts}`}>
      {content.map((post) => <PostCard key={post.id} post={post} onChange={updatePost} onDelete={deletePost} />)}
    </div> : <ul className={styles.shopGrid}>{content.map((shop) => <FollowedShop key={shop.shopId} shop={shop} viewerUsername={viewerUsername} />)}</ul>}
    {totalPages > 1 && <nav className={styles.pagination} aria-label={`${type === "posts" ? "Post" : "Following"} pages`}>
      <button type="button" className={styles.secondaryButton} disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
      <span>Page {page + 1} of {totalPages}</span>
      <button type="button" className={styles.secondaryButton} disabled={last || page + 1 >= totalPages} onClick={() => changePage(page + 1)}>Next</button>
    </nav>}
  </>;
}

function ProfileContent({ profile, refresh, session }) {
  const [tab, setTab] = useState("posts");
  const [shareStatus, setShareStatus] = useState("");
  const tabRefs = useRef({});
  const isOwn = session.status === "authenticated" && userHandle(session.identity.username).toLowerCase() === profile.username.toLowerCase();
  const roleLabel = profile.role === "SHOP" ? "Shop owner" : profile.role === "ADMIN" ? "Community admin" : "Community member";
  const tabs = [
    { id: "posts", label: "Posts", icon: "posts", count: profile.postCount },
    { id: "following", label: "Following", icon: "shop", count: profile.followingCount },
    { id: "about", label: "About", icon: "user" },
  ];

  useEffect(() => {
    if (!isOwn) return;
    window.addEventListener(FOLLOW_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_CHANGE_EVENT, refresh);
  }, [isOwn, refresh]);

  const shareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]);
      setShareStatus("Profile link copied.");
    } catch {
      setShareStatus("Couldn't copy the link. You can copy it from your browser's address bar.");
    }
  };
  const tabKeyDown = (event, index) => {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[tabs[next].id]?.focus();
  };

  return <>
    <header className={styles.profileCard}>
      <div className={styles.cover} aria-hidden="true"><span>GOOD FINDS. GREAT CONNECTIONS.</span><span className={styles.coverWord}>Your kind of community.</span></div>
      <div className={styles.profileInfo}>
        <div className={styles.identityRow}>
          <span className={styles.avatar} aria-hidden="true">{profile.username.slice(0, 2).toUpperCase()}</span>
          <div className={styles.actions}>
            {isOwn && <Link href="/profile" className={styles.secondaryButton}>Manage account</Link>}
            {profile.shopUsername && <Link href={`/shops/${encodeURIComponent(profile.shopUsername)}`} className={styles.primaryButton}><Icon name="shop" />Visit shop</Link>}
            <button type="button" className={styles.secondaryButton} onClick={shareProfile}><Icon name="share" /><span>Share profile</span></button>
          </div>
        </div>
        <div className={styles.profileName}><h1>{profile.username}</h1><span className={styles.badge}>{roleLabel}</span></div>
        <p className={styles.handle}>@{profile.username}</p>
        <p className={styles.bio}>{profile.shopName ? <>The person behind <Link href={`/shops/${encodeURIComponent(profile.shopUsername)}`}>{profile.shopName}</Link>.</> : "Discovering favorites and sharing a little inspiration."}</p>
        <div className={styles.stats}>
          <button type="button" onClick={() => setTab("posts")}><strong>{profile.postCount.toLocaleString()}</strong><span>Posts</span></button>
          <button type="button" onClick={() => setTab("following")}><strong>{profile.followingCount.toLocaleString()}</strong><span>Following</span></button>
        </div>
        {shareStatus && <p className={styles.shareStatus} role="status">{shareStatus}</p>}
      </div>
      <div className={styles.tabBar} role="tablist" aria-label="Profile sections">
        {tabs.map((item, index) => <button type="button" key={item.id} ref={(element) => { tabRefs.current[item.id] = element; }} id={`profile-tab-${item.id}`} role="tab" aria-selected={tab === item.id} aria-controls={`profile-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1} className={tab === item.id ? styles.activeTab : styles.tab} onClick={() => setTab(item.id)} onKeyDown={(event) => tabKeyDown(event, index)}>
          <Icon name={item.icon} />{item.label}{item.count !== undefined && <span>{item.count.toLocaleString()}</span>}
        </button>)}
      </div>
    </header>
    <div className={styles.contentLayout}>
      <section id={`profile-panel-${tab}`} role="tabpanel" aria-labelledby={`profile-tab-${tab}`} tabIndex={0} className={styles.panel}>
        {tab === "about" ? <div className={styles.aboutCard}>
          <p className={styles.eyebrow}>A little introduction</p><h2>About {profile.username}</h2>
          <p>A part of the SocialCart community. Explore their posts and discover the shops they follow.</p>
          <dl><div><dt>Username</dt><dd>@{profile.username}</dd></div><div><dt>Account</dt><dd>{roleLabel}</dd></div><div><dt>Posts shared</dt><dd>{profile.postCount.toLocaleString()}</dd></div><div><dt>Shops followed</dt><dd>{profile.followingCount.toLocaleString()}</dd></div>{profile.shopUsername && <div><dt>Shop</dt><dd><Link href={`/shops/${encodeURIComponent(profile.shopUsername)}`}>{profile.shopName || profile.shopUsername}</Link></dd></div>}</dl>
        </div> : <Activity key={`${tab}:${session.sessionKey}`} username={profile.username} type={tab} isOwn={isOwn} sessionKey={session.sessionKey} viewerUsername={session.identity?.username} onPostDelete={refresh} />}
      </section>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarCard}><span className={styles.sidebarIcon}><Icon name="shop" width="24" height="24" /></span><h2>Good taste is better shared.</h2><p>Find independent shops and new favorites from the SocialCart community.</p><Link href="/shop" className={styles.primaryButton}>Explore the marketplace</Link></div>
        {isOwn && <div className={styles.sidebarNote}><Icon name="plus" /><div><h2>Found something you love?</h2><p>Give it a place on your profile.</p><Link href="/post/create">Create a post</Link></div></div>}
        <p className={styles.sidebarFooter}>A little inspiration. A lot to discover.</p>
      </aside>
    </div>
  </>;
}

export default function UserProfile({ username }) {
  const session = useAccountSession();
  const [resource, setResource] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    getPublicUser(username, { signal: controller.signal })
      .then((profile) => {
        if (!controller.signal.aborted) setResource({ status: "ready", profile });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResource({ status: "error", error });
      });
    return () => controller.abort();
  }, [username, attempt]);

  return <main className={styles.page}><div className={styles.shell}>
    <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/">Discover</Link><span>/</span><span>Community profile</span></nav>
    {resource.status === "loading" ? <div className={styles.loadingCard} role="status"><div className={styles.loadingCover} /><div className={styles.loadingBody}><span className={styles.spinner} /><p>Loading profile...</p></div></div>
      : resource.status === "error" ? <div role="alert"><ProfileMessage title={resource.error.status === 404 ? "User not found" : "Profile unavailable"} onRetry={resource.error.status === 404 ? undefined : () => { setResource({ status: "loading" }); refresh(); }}>
        <p>{resource.error.status === 404 ? `We couldn't find a profile for @${userHandle(username)}.` : resource.error.message}</p><Link href="/" className={styles.primaryButton}>Back to discover</Link>
      </ProfileMessage></div>
      : <ProfileContent profile={resource.profile} refresh={refresh} session={session} />}
  </div></main>;
}
