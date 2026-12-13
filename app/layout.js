import FloatingAI from "./components/ai/AIWorkspace";
import Navbar from "./components/navbar/navbar";
import Footer from "./components/footer/footer";
import SiteChrome from "./components/siteChrome";
import CartSync from "./components/cart/cartSync";
import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <CartSync />
        <SiteChrome><Navbar /></SiteChrome>
        {children}
        <SiteChrome><Footer /></SiteChrome>
        <FloatingAI />
      </body>
    </html>
  );
}