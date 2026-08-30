import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { coloursOf, sizesOf, stockState } from "@/lib/products";
import type { Product } from "@/lib/types";
import { cn, discountPercent, formatPKR } from "@/lib/utils";

/**
 * One product tile in a grid.
 *
 * This is the component the whole shop leans on — it appears on the homepage,
 * the shop page and the "you may also like" row. Building it once means all
 * three stay identical for free.
 */
export function ProductCard({
  product,
  className,
  priority = false,
}: {
  product: Product;
  className?: string;
  /**
   * Set to true for the first few cards visible without scrolling.
   * It tells Next.js to load those images immediately instead of lazily,
   * which makes the page feel faster on a phone.
   */
  priority?: boolean;
}) {
  const discount = discountPercent(product.price, product.compareAtPrice);
  const stock = stockState(product);
  const sizes = sizesOf(product);
  const colours = coloursOf(product);

  return (
    <Link
      href={`/product/${product.slug}`}
      className={cn("group block", className)}
      aria-label={`${product.title}, ${formatPKR(product.price)}`}
    >
      <div className="relative overflow-hidden rounded-card bg-ink-50">
        {/*
          `fill` makes the image cover this box completely. The box itself is a
          square, which keeps every card in the grid exactly the same height
          even though the source photos will be different sizes.
        */}
        <div className="relative aspect-square">
          <Image
            src={product.images[0]}
            alt={product.title}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        {/* Badges sit on top of the image, top-left. */}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discount > 0 && stock !== "sold-out" && <Badge tone="sale">{discount}% OFF</Badge>}
          {stock === "low-stock" && <Badge tone="danger">Few left</Badge>}
        </div>

        {stock === "sold-out" && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Badge tone="neutral" className="bg-ink-900 text-white">
              Sold out
            </Badge>
          </div>
        )}
      </div>

      <div className="mt-3 space-y-1">
        <h3 className="text-sm font-semibold text-ink-900 group-hover:underline">
          {product.title}
        </h3>

        <p className="text-xs text-ink-500">
          {colours.length} {colours.length === 1 ? "colour" : "colours"} · Size {sizes[0]}–
          {sizes[sizes.length - 1]}
        </p>

        <div className="flex items-baseline gap-2 pt-0.5">
          <span className="text-base font-semibold text-ink-900">{formatPKR(product.price)}</span>
          {product.compareAtPrice && (
            <span className="text-sm text-ink-400 line-through">
              {formatPKR(product.compareAtPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
