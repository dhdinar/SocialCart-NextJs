import Link from "next/link";
import "./socialCartLogo.css";

export default function SocialCartLogo({ className = "" }) {
  return (
    <Link href="/" className={`social-cart-logo ${className}`.trim()}>
      Social<span>Cart</span>
    </Link>
  );
}
