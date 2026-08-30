import { ArrowRight, Banknote, Headphones, RotateCcw, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProductCard } from "@/components/product-card";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getAllProducts } from "@/lib/catalog";
import { site } from "@/lib/site";
import { formatPKR } from "@/lib/utils";

/**
 * HOMEPAGE
 *
 * Read top to bottom, it answers a first-time visitor's questions in the order
 * they actually ask them:
 *   1. What is this shop?        -> hero
 *   2. Can I trust it?           -> trust strip
 *   3. What do you sell?         -> categories
 *   4. Show me                   -> product grid
 *   5. What if something's wrong -> help band
 *
 * All products are dummy data from src/data/products.ts.
 */

const TRUST_POINTS = [
  {
    icon: Banknote,
    title: "Cash on Delivery",
    body: "Pay the rider when your parcel reaches you. No advance payment.",
  },
  {
    icon: Truck,
    title: `Free over ${formatPKR(site.freeDeliveryOver)}`,
    body: `Delivered in ${site.deliveryDays} to every major city.`,
  },
  {
    icon: RotateCcw,
    title: "Easy exchange",
    body: "Wrong size? Exchange it within 7 days of delivery.",
  },
  {
    icon: Headphones,
    title: "We answer on WhatsApp",
    body: "Ask about sizing or your order before you buy.",
  },
];

const CATEGORIES = [
  {
    href: "/shop/shoes",
    label: "Shoes",
    blurb: "Leather, canvas, chappals",
    image: "/category-shoes.jpg",
  },
  {
    href: "/shop/clothes",
    label: "Clothes",
    blurb: "Tees, kurtas, denim",
    image: "/category-clothes.jpg",
  },
];

function Hero() {
  return (
    <section className="relative">
      {/*
        Two different shapes for two different screens.
        A phone gets a tall 4:5 image because a wide one leaves the subject
        tiny; a desktop gets a wide banner. `object-cover` crops rather than
        squashes, so the picture never distorts.
      */}
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
        <Image
          src="/hero.jpg"
          alt="Imported shoes and clothing from Qadam"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        {/*
          A dark scrim over the photo. Without it, white text sits on whatever
          the photo happens to be and becomes unreadable the day the picture
          changes. Bottom-up on phones, left-to-right on wider screens.
        */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/45 to-ink-950/10 sm:bg-gradient-to-r sm:from-ink-950/85 sm:via-ink-950/50 sm:to-ink-950/10" />

        <Container className="absolute inset-0 flex items-end pb-8 sm:items-center sm:pb-0">
          <div className="max-w-lg text-white">
            <p className="mb-3 inline-flex rounded-full bg-brand-500 px-3 py-1 text-xs font-bold tracking-wide text-ink-950">
              NEW SEASON IN
            </p>

            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Imported shoes &amp; clothing, delivered across Pakistan
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
              Pay cash when it arrives. Free delivery over {formatPKR(site.freeDeliveryOver)},
              anywhere in the country.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop" className={buttonStyles({ variant: "brand", size: "lg" })}>
                Shop all products
              </Link>
              <Link
                href="/shop/shoes"
                className={buttonStyles({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/40 bg-white/10 text-white hover:bg-white/20",
                })}
              >
                Browse shoes
              </Link>
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section className="border-b border-ink-200 bg-ink-50">
      <Container className="py-8">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
          {TRUST_POINTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 ring-1 ring-ink-200">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink-900">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-600">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Categories() {
  return (
    <Container className="py-12 sm:py-16">
      <h2 className="text-2xl font-bold sm:text-3xl">Shop by category</h2>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.href}
            href={cat.href}
            className="group relative block overflow-hidden rounded-card"
          >
            <div className="relative aspect-[4/3] sm:aspect-[3/2]">
              <Image
                src={cat.image}
                alt={cat.label}
                fill
                sizes="(min-width: 640px) 50vw, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/75 to-transparent" />
            </div>

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
              <div>
                <p className="font-display text-xl font-bold sm:text-2xl">{cat.label}</p>
                <p className="text-sm text-white/80">{cat.blurb}</p>
              </div>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30 transition-colors group-hover:bg-white group-hover:text-ink-900">
                <ArrowRight className="size-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </Container>
  );
}

async function NewArrivals() {
  const products = (await getAllProducts()).slice(0, 8);

  return (
    <Container className="pb-12 sm:pb-16">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold sm:text-3xl">New arrivals</h2>
          <p className="mt-1 text-sm text-ink-600">Fresh stock, ready to ship today.</p>
        </div>

        <Link
          href="/shop"
          className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-ink-900 hover:underline sm:inline-flex"
        >
          View all
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {products.map((product, i) => (
          <ProductCard key={product.id} product={product} priority={i < 2} />
        ))}
      </div>

      {/* On phones the "View all" link moves below the grid, where the thumb is. */}
      <div className="mt-8 sm:hidden">
        <Link href="/shop" className={buttonStyles({ variant: "outline", className: "w-full" })}>
          View all products
        </Link>
      </div>
    </Container>
  );
}

function HelpBand() {
  return (
    <section className="bg-ink-900 text-white">
      <Container className="flex flex-col items-start gap-6 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-lg">
          <h2 className="text-xl font-bold sm:text-2xl">Not sure about your size?</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">
            Message us before you order. We will check the measurements against your usual size and
            tell you honestly if it will fit — it saves you a return and saves us a delivery.
          </p>
        </div>

        <a
          href={`https://wa.me/${site.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles({ variant: "brand", size: "lg", className: "shrink-0" })}
        >
          Ask on WhatsApp
        </a>
      </Container>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <Categories />
      <NewArrivals />
      <HelpBand />
    </>
  );
}
