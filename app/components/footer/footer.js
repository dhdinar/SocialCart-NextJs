import Link from "next/link";
import "./footer.css";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        {/* Row 1: Primary site links */}
        <div className="footer-links-row">
          <Link href="/">Discover</Link>
          <span className="footer-sep">|</span>
          <Link href="/shop">Shop Market</Link>
          <span className="footer-sep">|</span>
          <Link href="/following">Following</Link>
          <span className="footer-sep">|</span>
          <Link href="/About">About SocialCart</Link>
          <span className="footer-sep">|</span>
          <Link href="/saved">Saved Items</Link>
          <span className="footer-sep">|</span>
          <Link href="/search">Search</Link>
          <span className="footer-sep">|</span>
          <Link href="/authentication/shopregister">Open a Shop</Link>
          <span className="footer-sep">|</span>
          <Link href="/seller">Seller Central</Link>
          <span className="footer-sep">|</span>
          <Link href="/orders">My Orders</Link>
          <span className="footer-sep">|</span>
          <Link href="/cart">Cart</Link>
        </div>

        {/* Row 2: Policies & Legal */}
        <div className="footer-links-row secondary">
          <Link href="/About">Privacy Policy</Link>
          <span className="footer-sep">|</span>
          <Link href="/About">Terms of Use</Link>
          <span className="footer-sep">|</span>
          <Link href="/About">Intellectual Property</Link>
          <span className="footer-sep">|</span>
          <Link href="/About">Trust &amp; Safety</Link>
          <span className="footer-sep">|</span>
          <Link href="/About">Maker Community Guidelines</Link>
        </div>

        {/* Row 3: Copyright */}
        <div className="footer-copyright-row">
          <span>
            &copy; {new Date().getFullYear()} SocialCart.com. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
