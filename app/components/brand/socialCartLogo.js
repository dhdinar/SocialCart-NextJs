import Link from "next/link";
import "./socialCartLogo.css";

export default function SocialCartLogo({ className = "" }) {
  return (
    <Link href="/" className={`social-cart-logo ${className}`.trim()}>
      <span className="social-cart-logo-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M3 5h2l2.2 9.5a2 2 0 0 0 2 1.5h7.6a2 2 0 0 0 1.9-1.4L21 8H6" />
          <circle cx="10" cy="20" r="1.2" />
          <circle cx="18" cy="20" r="1.2" />
        </svg>
      </span>
      <span className="social-cart-logo-word">Social<span>Cart</span></span>
    </Link>
  );
}
