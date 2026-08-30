import { ChevronRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { TrackEvent } from "@/components/analytics/track-event";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { Container } from "@/components/ui/container";
import { getAllProducts, getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { totalStock } from "@/lib/products";
import { site } from "@/lib/site";
import { discountPercent, formatPKR } from "@/lib/utils";

/**
 * PRODUCT DETAILS PAGE — /product/oxford-leather-derby
 *
 * The `[slug]` folder name makes this one file serve all twelve products.
 * Whatever sits in the URL after /product/ arrives as `params.slug`.
 */

/**
 * Builds every product page ahead of time, at build time rather than on
 * request. Pages are then served as ready-made HTML, which matters on a slow
 * mobile connection.
 */
export async function generateStaticParams() {
  const products = await getAllProducts();
  return products.map((product) => ({ slug: product.slug }));
}

/** The browser tab title and the preview card shown when a link is shared. */
export async function generateMetadata(props: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);

  if (!product) return { title: "Product not found" };

  return {
    title: product.title,
    description: product.description.slice(0, 155),
    openGraph: {
      title: `${product.title} — ${formatPKR(product.price)}`,
      description: product.description.slice(0, 155),
      images: [product.images[0]],
    },
  };
}

const DELIVERY_POINTS = [
  {
    icon: Truck,
    title: "Delivery",
    body: `Delivered in ${site.deliveryDays} across Pakistan. Delivery is ${formatPKR(site.deliveryCharge)}, free on orders over ${formatPKR(site.freeDeliveryOver)}.`,
  },
  {
    icon: RotateCcw,
    title: "Exchange & returns",
    body: "Wrong size or not as described? Exchange within 7 days of delivery. The item must be unworn with its packaging.",
  },
  {
    icon: ShieldCheck,
    title: "Cash on Delivery",
    body: "Pay the rider when the parcel reaches you. Check the parcel before paying.",
  },
];

export default async function ProductPage(props: PageProps<"/product/[slug]">) {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);

  // An unknown slug must show the 404 page, not a broken page.
  if (!product) notFound();

  const discount = discountPercent(product.price, product.compareAtPrice);
  const soldOut = totalStock(product) === 0;
  const related = await getRelatedProducts(product);

  return (
    /* Bottom padding leaves room for the sticky buy bar on phones. */
    <Container className="pb-32 pt-6 lg:pb-16">
      <TrackEvent
        event="ViewContent"
        products={[{ id: product.id, title: product.title, price: product.price }]}
        value={product.price}
      />

      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1 text-xs text-ink-500">
        <Link href="/" className="hover:text-ink-900">
          Home
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/shop/${product.category}`} className="capitalize hover:text-ink-900">
          {product.category}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate text-ink-700">{product.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/*
          The gallery sticks in place on a desktop while the details scroll,
          so the picture stays visible the whole time.
        */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ProductGallery
            images={product.images}
            title={product.title}
            discount={discount}
            soldOut={soldOut}
          />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{product.title}</h1>

          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-bold text-ink-900">{formatPKR(product.price)}</span>

            {product.compareAtPrice && (
              <>
                <span className="text-lg text-ink-400 line-through">
                  {formatPKR(product.compareAtPrice)}
                </span>
                <span className="text-sm font-semibold text-danger-600">
                  Save {formatPKR(product.compareAtPrice - product.price)}
                </span>
              </>
            )}
          </div>

          <p className="mt-1 text-xs text-ink-500">Inclusive of all taxes</p>

          <ProductPurchase product={product} />

          <div className="mt-8 border-t border-ink-200 pt-6">
            <h2 className="text-sm font-semibold text-ink-900">Description</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{product.description}</p>

            <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-ink-500">Product code</dt>
              <dd className="text-ink-800">{product.sku}</dd>
              <dt className="text-ink-500">Category</dt>
              <dd className="capitalize text-ink-800">{product.category}</dd>
            </dl>
          </div>

          {/*
            Native <details> elements — they open and close with no JavaScript
            at all, and screen readers already understand them.
          */}
          <div className="mt-6 divide-y divide-ink-200 border-y border-ink-200">
            {DELIVERY_POINTS.map(({ icon: Icon, title, body }) => (
              <details key={title} className="group py-4">
                <summary className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink-900 marker:content-['']">
                  <Icon className="size-4 shrink-0 text-brand-600" />
                  {title}
                  <ChevronRight className="ml-auto size-4 text-ink-400 transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-2 pl-7 text-sm leading-relaxed text-ink-600">{body}</p>
              </details>
            ))}
          </div>

          <p className="mt-6 text-sm text-ink-600">
            Not sure about the size?{" "}
            <a
              href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hi ${site.name}, I have a question about the ${product.title}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink-900 underline underline-offset-2"
            >
              Ask us on WhatsApp
            </a>{" "}
            before you order.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold sm:text-2xl">You may also like</h2>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}
