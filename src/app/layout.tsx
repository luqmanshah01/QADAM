import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";
import { Pixels } from "@/components/analytics/pixels";
import { CartProvider } from "@/components/cart/cart-provider";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { StorefrontChrome } from "@/components/layout/storefront-chrome";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { site } from "@/lib/site";

/**
 * Fonts are downloaded and served from our own domain by next/font, rather than
 * requested from Google on every visit. That is faster on a Pakistani mobile
 * connection and avoids a layout jump when the font finally loads.
 */
const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#1c1a17",
};

/**
 * The root layout wraps every single page.
 *
 * Whatever we put here — navbar, footer, WhatsApp button — appears on all
 * pages without us repeating it. `children` is the page currently being viewed.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-ink-900">
        <Pixels />

        {/*
          CartProvider wraps everything, because both the navbar badge and the
          product page need to read and change the same cart.
        */}
        <CartProvider>
          <StorefrontChrome>
            <Navbar />
          </StorefrontChrome>

          <main className="flex-1">{children}</main>

          <StorefrontChrome>
            <Footer />
            <WhatsAppButton />
          </StorefrontChrome>
        </CartProvider>
      </body>
    </html>
  );
}
