"use client";

import { usePathname } from "next/navigation";

/** Hides the marketplace navbar/footer on routes that render their own shell (the admin panel). */
export default function SiteChrome({ children }) {
  const pathname = usePathname();
  return pathname?.startsWith("/admin") ? null : children;
}
