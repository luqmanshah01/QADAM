"use client";

import { Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { useCart } from "@/components/cart/cart-provider";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Container } from "@/components/ui/container";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The site header.
 *
 * Marked "use client" because it holds state — whether the mobile menu is open.
 * Anything that has to remember something or respond to a tap needs to run in
 * the browser, and that is what "use client" means.
 */
export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  /*
    `hydrated` is false until the cart has been read from browser storage.
    Showing the badge before then would make the server's HTML disagree with
    the browser's, and the number would visibly flicker from 0 to 3.
  */
  const { count, hydrated } = useCart();
  const cartCount = hydrated ? count : 0;

  return (
    <header className="sticky top-0 z-50 border-b border-ink-200 bg-white/95 backdrop-blur">
      <AnnouncementBar />

      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Mobile: hamburger. Hidden from md upwards. */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="-ml-2 rounded-full p-2 text-ink-700 hover:bg-ink-100 md:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>

          <Link
            href="/"
            className="font-display text-xl font-extrabold tracking-tight text-ink-900 md:text-2xl"
          >
            {site.name}
          </Link>

          {/* Desktop navigation. Hidden on phones. */}
          <nav className="hidden items-center gap-8 md:flex">
            {site.nav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-ink-900",
                    active ? "text-ink-900" : "text-ink-600",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              href="/search"
              className="rounded-full p-2 text-ink-700 hover:bg-ink-100"
              aria-label="Search products"
            >
              <Search className="size-5" />
            </Link>

            <Link
              href="/account"
              className="rounded-full p-2 text-ink-700 hover:bg-ink-100"
              aria-label="My account"
            >
              <UserRound className="size-5" />
            </Link>

            <Link
              href="/cart"
              className="relative rounded-full p-2 text-ink-700 hover:bg-ink-100"
              aria-label={`Cart, ${cartCount} items`}
            >
              <ShoppingBag className="size-5" />
              {cartCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-ink-950">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </Container>

      {/* Mobile slide-out menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink-950/40"
          />

          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-ink-200 px-4">
              <span className="font-display text-xl font-extrabold">{site.name}</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="rounded-full p-2 text-ink-700 hover:bg-ink-100"
                aria-label="Close menu"
              >
                <X className="size-5" />
              </button>
            </div>

            <nav className="flex flex-col p-2">
              {site.nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-base font-medium text-ink-800 hover:bg-ink-50"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/track"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-medium text-ink-800 hover:bg-ink-50"
              >
                Track my order
              </Link>
              <Link
                href="/account"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-medium text-ink-800 hover:bg-ink-50"
              >
                My account
              </Link>
            </nav>

            <div className="mt-auto border-t border-ink-200 p-4 text-sm text-ink-600">
              <p className="font-medium text-ink-900">Need help?</p>
              <a href={`mailto:${site.email}`} className="mt-1 block hover:underline">
                {site.email}
              </a>
              <a href={`https://wa.me/${site.whatsapp}`} className="block hover:underline">
                WhatsApp {site.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
