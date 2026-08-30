"use client";

import { usePathname } from "next/navigation";

/**
 * Hides the shop's navbar, footer and WhatsApp button on admin pages.
 *
 * The admin panel is a different kind of screen — it is a tool for running the
 * shop, not a shopfront — so it gets its own header instead of the customer
 * navigation. This wrapper is the smallest way to arrange that without moving
 * every page into a different folder.
 */
export function StorefrontChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return <>{children}</>;
}
