"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getStoredCart, saveCart } from "../../shopData";
import { getProductImage } from "../../lib/catalog";
import { userProfileHref } from "../../lib/userProfile";
import Login from "../../authentication/login/login";
import SocialCartLogo from "../brand/socialCartLogo";
import "./navbar.css";

/** The price paid per unit: the discount price when it is lower. */
function unitPrice(item) {
  const price = Number(item.price) || 0;
  const discount = item.discountPrice != null ? Number(item.discountPrice) : NaN;
  return discount < price ? discount : price;
}

export default function Navbar() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(null);
  const [profileName, setProfileName] = useState("Account");
  const [profileRole, setProfileRole] = useState("USER");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState(null);
  const isMobileMenuOpen = mobileMenuPath === pathname;
  const navbarRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;

    const closeOutside = (event) => {
      if (!navbarRef.current?.contains(event.target)) setMobileMenuPath(null);
    };
    const closeWithEscape = (event) => {
      if (event.key === "Escape") {
        setMobileMenuPath(null);
        setIsProfileOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 769px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileMenuPath(null);
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const updateAuthState = () => {
      const token =
        window.localStorage.getItem("jwt") ||
        window.sessionStorage.getItem("jwt");
      setIsLoggedIn(Boolean(token));
      if (!token) {
        setProfileName("Account");
        setProfileRole("USER");
        return;
      }

      try {
        const claims = JSON.parse(window.atob(token.split(".")[1]));
        const role = window.localStorage.getItem("role") ||
          window.sessionStorage.getItem("role") ||
          claims.role ||
          claims.roles;
        const normalizedRole = Array.isArray(role) ? role[0] : role;
        setProfileName(
          claims.username || claims.preferred_username || claims.sub || "Account",
        );
        setProfileRole(
          String(normalizedRole || "USER").replace(/^ROLE_/i, "").toUpperCase(),
        );
      } catch {
        setProfileName("Account");
        setProfileRole("USER");
      }
    };

    updateAuthState();
    const updateCartCount = () => {
      const storedCart = getStoredCart();
      setCart(storedCart);
      setCartCount(
        Number(window.localStorage.getItem("socialcart-cart-count") || 0),
      );
    };
    updateCartCount();
    window.addEventListener("storage", updateAuthState);
    window.addEventListener("auth-change", updateAuthState);
    window.addEventListener("cart-change", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateAuthState);
      window.removeEventListener("auth-change", updateAuthState);
      window.removeEventListener("cart-change", updateCartCount);
    };
  }, []);

  useEffect(() => {
    if (!isProfileOpen) return undefined;

    const closeProfileMenu = (event) => {
      if (!profileMenuRef.current?.contains(event.target)) {
        setIsProfileOpen(false);
      }
      if (event.key === "Escape") setIsProfileOpen(false);
    };

    document.addEventListener("mousedown", closeProfileMenu);
    document.addEventListener("keydown", closeProfileMenu);
    return () => {
      document.removeEventListener("mousedown", closeProfileMenu);
      document.removeEventListener("keydown", closeProfileMenu);
    };
  }, [isProfileOpen]);

  useEffect(() => {
    if (!isCartOpen) return undefined;

    const closeWithEscape = (event) => {
      if (event.key === "Escape") setIsCartOpen(false);
    };

    document.addEventListener("keydown", closeWithEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", closeWithEscape);
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  useEffect(() => {
    if (!isLoginOpen) return undefined;

    const closeWithEscape = (event) => {
      if (event.key === "Escape") setIsLoginOpen(false);
    };

    document.addEventListener("keydown", closeWithEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", closeWithEscape);
      document.body.style.overflow = "";
    };
  }, [isLoginOpen]);

  const updateQuantity = (id, change) => {
    const updatedCart = cart
      .map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + change } : item,
      )
      .filter((item) => item.quantity > 0);

    setCart(updatedCart);
    saveCart(updatedCart);
  };

  const cartTotal = cart.reduce(
    (total, item) => total + unitPrice(item) * item.quantity,
    0,
  );

  return (
    <nav className="navbar" ref={navbarRef} aria-label="Main navigation">
      <SocialCartLogo className="navbar-logo" />

      <button
        type="button"
        className="nav-menu-toggle"
        ref={mobileMenuButtonRef}
        aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isMobileMenuOpen}
        aria-controls="navbar-menu"
        onClick={() => {
          setMobileMenuPath(isMobileMenuOpen ? null : pathname);
          setIsProfileOpen(false);
        }}
      >
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>

      <div
        id="navbar-menu"
        className={`navbar-menu${isMobileMenuOpen ? " is-open" : ""}`}
        onClick={(event) => {
          if (event.target.closest("a")) setMobileMenuPath(null);
        }}
      >
      <ul className="nav-links">
        <li>
          <Link href="/" className={pathname === "/" ? "active" : ""}>Discover</Link>
        </li>
        <li>
          <Link href="/eHome" className={pathname.startsWith("/eHome") ? "active" : ""}>Shop</Link>
        </li>
        <li>
          <Link href="/following" className={pathname === "/following" ? "active" : ""}>Following</Link>
        </li>
        <li>
          <Link href="/About" className={pathname === "/About" ? "active" : ""}>About</Link>
        </li>
        <li>
          <Link href="/saved" className={pathname === "/saved" ? "active" : ""}>Saved</Link>
        </li>
        <li><Link href="/ai" className={pathname === "/ai" ? "active" : ""}>AI Assistant</Link></li>
      </ul>

      <div className="nav-actions">
        <Link href="/search" className="search-link" aria-label="Search">
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.3" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <span>Search</span>
        </Link>
        <button
          type="button"
          className="cart-link cart-trigger"
          onClick={() => {
            setMobileMenuPath(null);
            setIsCartOpen(true);
          }}
          aria-label={`Open cart with ${cartCount} items`}
        >
          <span className="cart-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 1.9-1.4L21 8H6" />
              <circle cx="10" cy="20" r="1.3" />
              <circle cx="18" cy="20" r="1.3" />
            </svg>
          </span>
          <span className="cart-label">Cart</span>
          {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
        </button>
        {isLoggedIn === null ? (
          <span className="login-btn auth-placeholder" aria-hidden="true" />
        ) : isLoggedIn ? (
          <div className="profile-menu" ref={profileMenuRef}>
            <button
              type="button"
              className="profile-trigger"
              aria-label="Open account menu"
              aria-expanded={isProfileOpen}
              aria-haspopup="menu"
              onClick={() => setIsProfileOpen((open) => !open)}
            >
              <span className="profile-trigger-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <circle cx="12" cy="8" r="3.2" />
                  <path d="M5.5 20c.8-3.1 3.1-5 6.5-5s5.7 1.9 6.5 5" />
                </svg>
              </span>
            </button>
            {isProfileOpen && (
              <div className="profile-menu-panel" role="menu">
                <div className="profile-menu-summary">
                  <span className="profile-menu-avatar" aria-hidden="true">
                    {profileName.charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <strong>{profileName}</strong>
                    <small>{profileRole === "SHOP" ? "Shop account" : "Buyer account"}</small>
                  </span>
                </div>
                <Link href="/profile" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                  Account center
                </Link>
                {profileName !== "Account" && <Link href={userProfileHref(profileName)} role="menuitem" onClick={() => setIsProfileOpen(false)}>
                  My public profile
                </Link>}
                {profileRole === "SHOP" ? (
                  <>
                    <Link href="/seller" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                      Seller dashboard
                    </Link>
                    <Link href="/authentication/shop/product" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                      Add a product
                    </Link>
                    <Link href="/authentication/shop/profile" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                      Edit shop profile
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/orders" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                      My orders
                    </Link>
                    <Link href="/saved" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                      Saved items
                    </Link>
                    <Link href="/following" role="menuitem" onClick={() => setIsProfileOpen(false)}>
                      Following
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          isLoggedIn ? (
            <Link href="/profile" className="login-btn">Profile</Link>
          ) : (
            <button type="button" className="login-btn login-trigger" onClick={() => {
              setMobileMenuPath(null);
              setIsLoginOpen(true);
            }}>
              <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
                <circle cx="12" cy="8" r="3.2" />
                <path d="M5.5 20c.8-3.1 3.1-5 6.5-5s5.7 1.9 6.5 5" />
              </svg>
              <span>Login</span>
            </button>
          )
        )}
      </div>
      </div>
      {isLoginOpen && <Login onClose={() => setIsLoginOpen(false)} />}
      {isCartOpen && (
        <div className="cart-drawer-layer">
          <button
            type="button"
            className="cart-drawer-backdrop"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart"
          />
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
            <div className="cart-drawer-header">
              <div>
                {/* <p className="cart-drawer-eyebrow">Your picks</p> */}
                <h2 id="cart-drawer-title">My Cart</h2>
              </div>
              <button type="button" className="cart-close" onClick={() => setIsCartOpen(false)} aria-label="Close cart">×</button>
            </div>

            {cart.length === 0 ? (
              <div className="cart-drawer-empty">
                <p>Your cart is waiting for something good.</p>
                <Link href="/shop" className="drawer-action" onClick={() => setIsCartOpen(false)}>Explore shop</Link>
              </div>
            ) : (
              <>
                <div className="cart-drawer-items">
                  {cart.map((item) => (
                    <div className="cart-drawer-item" key={item.id}>
                      <img src={getProductImage(item)} alt="" />
                      <div className="cart-drawer-item-info">
                        <strong>{item.name}</strong>
                        <span>{item.shop}</span>
                        <div className="drawer-item-bottom">
                          <div className="drawer-quantity">
                            <button type="button" onClick={() => updateQuantity(item.id, -1)} aria-label={`Decrease ${item.name} quantity`}>−</button>
                            <span>{item.quantity}</span>
                            <button type="button" onClick={() => updateQuantity(item.id, 1)} aria-label={`Increase ${item.name} quantity`}>+</button>
                          </div>
                          <b>${(unitPrice(item) * item.quantity).toFixed(2)}</b>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-drawer-footer">
                  <div className="drawer-total"><span>Total</span><strong>${cartTotal.toFixed(2)}</strong></div>
                  <Link href="/cart" className="drawer-action" onClick={() => setIsCartOpen(false)}>View full cart</Link>
                  <Link href="/checkout" className="drawer-checkout" onClick={() => setIsCartOpen(false)}>Checkout</Link>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </nav>
  );
}
