"use client";

import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";

import { useCart } from "@/components/cart/cart-provider";
import { track } from "@/lib/analytics";
import { SizeGuideDialog } from "@/components/product/size-guide-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { coloursOf, sizeAvailability, variantFor } from "@/lib/products";
import type { Product } from "@/lib/types";
import { cn, formatPKR } from "@/lib/utils";

/**
 * Everything on the product page that the customer interacts with: colour,
 * size, quantity and Add to Cart — plus the bar that sticks to the bottom of
 * a phone screen so the buy button is never scrolled away.
 */
export function ProductPurchase({ product }: { product: Product }) {
  const { add, error: cartError, busy } = useCart();
  const colours = coloursOf(product);

  const [colour, setColour] = useState(colours[0]);
  const [size, setSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sizes = sizeAvailability(product, colour);
  const selected = size ? variantFor(product, size, colour) : undefined;
  const stock = selected?.stock ?? 0;
  const everythingSoldOut = sizes.every((s) => s.stock === 0);

  /** Changing colour can invalidate the chosen size, so clear it. */
  function chooseColour(next: string) {
    setColour(next);
    setSize(null);
    setQuantity(1);
    setError(null);
    setAdded(false);
  }

  function chooseSize(next: string, available: boolean) {
    if (!available) return;
    setSize(next);
    setQuantity(1);
    setError(null);
    setAdded(false);
  }

  async function addToCart() {
    if (!size) {
      setError("Please choose a size first.");
      return;
    }

    if (!selected || selected.stock === 0) {
      setError("That size is sold out in this colour.");
      return;
    }

    setError(null);

    /*
      Wait for the server before saying "Added". The basket lives there now, so
      claiming success and then quietly failing would send someone to a cart
      that does not contain what they just bought.
    */
    const succeeded = await add(product.id, selected.id, quantity);

    if (!succeeded) {
      setError(cartError ?? "Could not add that to your cart. Please try again.");
      return;
    }

    // Reported only after the server accepted it, so the numbers are real.
    track("AddToCart", {
      products: [{ id: product.id, title: product.title, price: product.price, quantity }],
      value: product.price * quantity,
    });

    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  const canBuy = Boolean(size) && stock > 0;

  return (
    <div>
      {/* Colour */}
      <div className="mt-6">
        <p className="text-sm font-semibold text-ink-900">
          Colour: <span className="font-normal text-ink-600">{colour}</span>
        </p>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {colours.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => chooseColour(c)}
              aria-pressed={c === colour}
              className={cn(
                "h-10 rounded-full border px-4 text-sm font-medium transition-colors",
                c === colour
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-300 bg-white text-ink-800 hover:border-ink-500",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-ink-900">
            Size{size && <span className="font-normal text-ink-600">: {size}</span>}
          </p>
          <SizeGuideDialog category={product.category} />
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {sizes.map(({ size: s, stock: sStock }) => {
            const available = sStock > 0;
            return (
              <button
                key={s}
                type="button"
                onClick={() => chooseSize(s, available)}
                disabled={!available}
                aria-pressed={s === size}
                title={available ? undefined : "Sold out in this colour"}
                className={cn(
                  "h-11 min-w-11 rounded-xl border px-3.5 text-sm font-semibold transition-colors",
                  !available &&
                    "cursor-not-allowed border-ink-200 bg-ink-50 text-ink-300 line-through",
                  available &&
                    s === size &&
                    "border-ink-900 bg-ink-900 text-white",
                  available &&
                    s !== size &&
                    "border-ink-300 bg-white text-ink-800 hover:border-ink-500",
                )}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Honest stock messages, driven by the real variant number. */}
        <div className="mt-3 min-h-6">
          {everythingSoldOut && <Badge tone="danger">Sold out in {colour}</Badge>}
          {!everythingSoldOut && selected && stock > 0 && stock <= 3 && (
            <Badge tone="danger">Only {stock} left in this size</Badge>
          )}
          {!everythingSoldOut && selected && stock > 3 && <Badge tone="success">In stock</Badge>}
        </div>
      </div>

      {/* Quantity */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-ink-900">Quantity</p>
        <div className="mt-2.5 inline-flex items-center rounded-full border border-ink-300">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="rounded-l-full p-3 text-ink-700 hover:bg-ink-50 disabled:opacity-40"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-10 text-center text-sm font-semibold" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(Math.max(stock, 1), q + 1))}
            disabled={!canBuy || quantity >= stock}
            aria-label="Increase quantity"
            className="rounded-r-full p-3 text-ink-700 hover:bg-ink-50 disabled:opacity-40"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      {/* Add to Cart */}
      <div className="mt-6">
        <Button
          variant={added ? "primary" : "brand"}
          size="lg"
          onClick={addToCart}
          disabled={everythingSoldOut || busy}
          className="w-full sm:w-auto sm:min-w-64"
        >
          {added ? (
            <>
              <Check className="size-5" /> Added
            </>
          ) : (
            <>
              <ShoppingBag className="size-5" />
              {everythingSoldOut ? "Sold out" : "Add to Cart"}
            </>
          )}
        </Button>

        {error && (
          <p role="alert" className="mt-2 text-sm font-medium text-danger-600">
            {error}
          </p>
        )}
      </div>

      {/*
        Sticky buy bar, phones only.

        On a phone the description and reviews push the buy button far off
        screen. Pinning price and Add to Cart to the bottom means the customer
        never has to scroll back up to buy.
      */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-600">{product.title}</p>
            <p className="text-base font-bold text-ink-900">{formatPKR(product.price)}</p>
          </div>

          <Button
            variant={added ? "primary" : "brand"}
            onClick={addToCart}
            disabled={everythingSoldOut || busy}
            className="shrink-0"
          >
            {added ? (
              <>
                <Check className="size-4" /> Added
              </>
            ) : everythingSoldOut ? (
              "Sold out"
            ) : (
              "Add to Cart"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
