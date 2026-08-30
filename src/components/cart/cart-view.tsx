"use client";

import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { useCart } from "@/components/cart/cart-provider";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { site } from "@/lib/site";
import { formatPKR } from "@/lib/utils";

export function CartView() {
  const {
    lines,
    count,
    subtotal,
    delivery,
    total,
    amountToFreeDelivery,
    hydrated,
    setQuantity,
    remove,
  } = useCart();

  // The cart lives in the browser, so there is nothing to show until it loads.
  if (!hydrated) {
    return (
      <Container className="py-10">
        <Skeleton className="h-9 w-40" />
        <div className="mt-8 space-y-4">
          <Skeleton className="h-28 w-full rounded-card" />
          <Skeleton className="h-28 w-full rounded-card" />
        </div>
      </Container>
    );
  }

  if (lines.length === 0) {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-ink-100">
            <ShoppingBag className="size-7 text-ink-500" />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold">Your cart is empty</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Nothing here yet. Have a look at what we have in stock — you pay only when it reaches
            your door.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/shop" className={buttonStyles({ variant: "primary", size: "lg" })}>
              Browse all products
            </Link>
            <Link
              href="/shop/shoes"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              Shop shoes
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold sm:text-3xl">
        Your cart{" "}
        <span className="text-lg font-medium text-ink-500">
          ({count} {count === 1 ? "item" : "items"})
        </span>
      </h1>

      <div className="mt-8 gap-10 lg:grid lg:grid-cols-[1fr_360px]">
        {/* Lines */}
        {/*
          `self-start` stops the list stretching to match the taller summary
          card beside it, which left a long empty bordered box under a single
          item.
        */}
        <ul className="divide-y divide-ink-200 border-y border-ink-200 lg:self-start">
          {lines.map((line) => (
            <li key={line.key} className="flex gap-4 py-5">
              <Link
                href={`/product/${line.slug}`}
                className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-ink-50 sm:size-28"
              >
                <Image
                  src={line.image}
                  alt={line.title}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/product/${line.slug}`}
                      className="text-sm font-semibold text-ink-900 hover:underline sm:text-base"
                    >
                      {line.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-600 sm:text-sm">
                      Size {line.size} · {line.colour}
                    </p>
                    {line.stock <= 3 && (
                      <p className="mt-1 text-xs font-medium text-danger-600">
                        Only {line.stock} left
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(line.variantId)}
                    aria-label={`Remove ${line.title}, size ${line.size}, ${line.colour}`}
                    className="-mr-2 -mt-1 shrink-0 rounded-full p-2 text-ink-500 hover:bg-ink-100 hover:text-danger-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                  <div className="inline-flex items-center rounded-full border border-ink-300">
                    <button
                      type="button"
                      onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="rounded-l-full p-2.5 text-ink-700 hover:bg-ink-50"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="min-w-9 text-center text-sm font-semibold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                      disabled={line.quantity >= line.stock}
                      aria-label="Increase quantity"
                      className="rounded-r-full p-2.5 text-ink-700 hover:bg-ink-50 disabled:opacity-40"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-ink-900 sm:text-base">
                      {formatPKR(line.lineTotal)}
                    </p>
                    {line.quantity > 1 && (
                      <p className="text-xs text-ink-500">{formatPKR(line.price)} each</p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Summary */}
        <aside className="mt-8 lg:mt-0 lg:self-start">
          <div className="rounded-card border border-ink-200 p-5 sm:p-6">
            <h2 className="text-base font-bold">Order summary</h2>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-600">Subtotal</dt>
                <dd className="font-medium text-ink-900">{formatPKR(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-600">Delivery</dt>
                <dd className="font-medium text-ink-900">
                  {delivery === 0 ? (
                    <span className="text-success-600">Free</span>
                  ) : (
                    formatPKR(delivery)
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-baseline justify-between border-t border-ink-200 pt-4">
              <span className="text-base font-bold">Total</span>
              <span className="text-xl font-extrabold">{formatPKR(total)}</span>
            </div>

            <p className="mt-1 text-xs text-ink-500">Payable in cash on delivery</p>

            {/*
              A nudge, not a trick: it states the real threshold and the real
              gap. Raising the average order value is the cheapest way to make
              a Cash-on-Delivery order profitable.
            */}
            {amountToFreeDelivery > 0 ? (
              <div className="mt-5 rounded-xl bg-brand-50 p-3.5">
                <p className="flex items-start gap-2 text-xs leading-relaxed text-brand-900">
                  <Truck className="mt-0.5 size-4 shrink-0 text-brand-600" />
                  <span>
                    Add {formatPKR(amountToFreeDelivery)} more and delivery is free.
                  </span>
                </p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-brand-200">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{
                      width: `${Math.min(100, (subtotal / site.freeDeliveryOver) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-5 flex items-center gap-2 rounded-xl bg-success-50 p-3.5 text-xs font-medium text-success-600">
                <Truck className="size-4 shrink-0" />
                You have free delivery on this order.
              </p>
            )}

            <Link
              href="/checkout"
              className={buttonStyles({ variant: "brand", size: "lg", className: "mt-5 w-full" })}
            >
              Proceed to checkout
            </Link>

            <Link
              href="/shop"
              className="mt-3 block text-center text-sm font-medium text-ink-600 hover:text-ink-900"
            >
              Continue shopping
            </Link>
          </div>

          <p className="mt-4 text-center text-xs leading-relaxed text-ink-500">
            Questions before you order?{" "}
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink-800 underline underline-offset-2"
            >
              Message us on WhatsApp
            </a>
          </p>
        </aside>
      </div>
    </Container>
  );
}
