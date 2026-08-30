"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { PRICE_BANDS, type ShopFilters } from "@/lib/products";
import { cn } from "@/lib/utils";

/**
 * The filter and sort controls.
 *
 * Every choice is written into the URL rather than held in memory. That means
 * the back button works, a filtered view can be sent to someone on WhatsApp,
 * and refreshing the page does not silently reset what the customer chose.
 */

type SizeOptions = { shoes: string[]; clothes: string[] };

export function ShopControls({
  filters,
  sizeOptions,
  resultCount,
}: {
  filters: ShopFilters;
  sizeOptions: SizeOptions;
  resultCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeCount = filters.sizes.length + (filters.price ? 1 : 0);

  useEffect(() => {
    if (!sheetOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  /** Rewrites one query parameter and navigates, leaving the others intact. */
  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function toggleSize(size: string) {
    const next = filters.sizes.includes(size)
      ? filters.sizes.filter((s) => s !== size)
      : [...filters.sizes, size];

    setParam("size", next.length ? next.join(",") : null);
  }

  function clearAll() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("size");
    params.delete("price");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const filterPanel = (
    <div className="space-y-7">
      {sizeOptions.shoes.length > 0 && (
        <SizeGroup
          heading={sizeOptions.clothes.length > 0 ? "Shoe size" : "Size"}
          sizes={sizeOptions.shoes}
          selected={filters.sizes}
          onToggle={toggleSize}
        />
      )}

      {sizeOptions.clothes.length > 0 && (
        <SizeGroup
          heading={sizeOptions.shoes.length > 0 ? "Clothing size" : "Size"}
          sizes={sizeOptions.clothes}
          selected={filters.sizes}
          onToggle={toggleSize}
        />
      )}

      <div>
        <h3 className="text-sm font-semibold text-ink-900">Price</h3>
        <div className="mt-2.5 space-y-2">
          {PRICE_BANDS.map((band) => {
            const active = filters.price === band.id;
            return (
              <button
                key={band.id}
                type="button"
                onClick={() => setParam("price", active ? null : band.id)}
                aria-pressed={active}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                  active
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-ink-200 bg-white text-ink-800 hover:border-ink-400",
                )}
              >
                {band.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeCount > 0 && (
        <button
          type="button"
          onClick={clearAll}
          className="text-sm font-medium text-ink-600 underline underline-offset-2 hover:text-ink-900"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      {/*
        On desktop this row spans both columns, sitting above the sidebar and
        the grid. The explicit placement matters: without it the sort control
        would drop into the sidebar column.
      */}
      <div className="flex items-center justify-between gap-3 border-b border-ink-200 pb-4 lg:col-span-2 lg:mb-6">
        <p className="text-sm text-ink-600">
          {resultCount} {resultCount === 1 ? "product" : "products"}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-300 px-4 text-sm font-medium text-ink-800 lg:hidden"
          >
            <SlidersHorizontal className="size-4" />
            Filters
            {activeCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-ink-900 text-[11px] font-bold text-white">
                {activeCount}
              </span>
            )}
          </button>

          <label className="sr-only" htmlFor="sort">
            Sort products
          </label>
          <select
            id="sort"
            value={filters.sort}
            onChange={(e) => setParam("sort", e.target.value === "featured" ? null : e.target.value)}
            className="h-10 rounded-full border border-ink-300 bg-white px-3.5 text-sm font-medium text-ink-800"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:col-start-1 lg:row-start-2 lg:block">{filterPanel}</aside>

      {/* Mobile sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[60] flex items-end lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-ink-950/50"
          />

          <div className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Filters</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close"
                className="-mr-2 rounded-full p-2 text-ink-600 hover:bg-ink-100"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-5">{filterPanel}</div>

            <Button
              variant="primary"
              size="lg"
              onClick={() => setSheetOpen(false)}
              className="mt-6 w-full"
            >
              Show {resultCount} {resultCount === 1 ? "product" : "products"}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function SizeGroup({
  heading,
  sizes,
  selected,
  onToggle,
}: {
  heading: string;
  sizes: string[];
  selected: string[];
  onToggle: (size: string) => void;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink-900">{heading}</h3>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {sizes.map((size) => {
          const active = selected.includes(size);
          return (
            <button
              key={size}
              type="button"
              onClick={() => onToggle(size)}
              aria-pressed={active}
              className={cn(
                "h-10 min-w-11 rounded-xl border px-3 text-sm font-semibold transition-colors",
                active
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-300 bg-white text-ink-800 hover:border-ink-500",
              )}
            >
              {size}
            </button>
          );
        })}
      </div>
    </div>
  );
}
