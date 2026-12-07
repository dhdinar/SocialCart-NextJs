import FloatingAI from "./components/ai/AIWorkspace";
import Navbar from "./components/navbar/navbar";
import Footer from "./components/footer/footer";
import SiteChrome from "./components/siteChrome";
import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SiteChrome><Navbar /></SiteChrome>
        {children}
        <SiteChrome><Footer /></SiteChrome>
        <FloatingAI />
      </body>
    </html>
  );
}