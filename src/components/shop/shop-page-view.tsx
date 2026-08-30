import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ProductCard } from "@/components/product-card";
import { ShopControls } from "@/components/shop/shop-controls";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { filterAndSort, parseFilters, sizeOptions } from "@/lib/products";
import type { Product } from "@/lib/types";

/**
 * The shared layout behind /shop, /shop/shoes and /shop/clothes.
 *
 * All three pages differ only in which products they start from and what the
 * heading says, so they share this one component rather than repeating the
 * grid, the filters and the empty state three times over.
 */
export function ShopPageView({
  title,
  description,
  products,
  searchParams,
}: {
  title: string;
  description: string;
  products: Product[];
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const filters = parseFilters(searchParams);
  const visible = filterAndSort(products, filters);
  const sizes = sizeOptions(products);

  return (
    <Container className="pb-16 pt-8">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-600 sm:text-base">{description}</p>
      </header>

      <div className="mt-8 lg:grid lg:grid-cols-[220px_1fr] lg:gap-10">
        {/*
          useSearchParams needs a Suspense boundary around it, otherwise the
          whole page is forced to render on every request instead of being
          served as ready-made HTML.
        */}
        <Suspense fallback={<div className="h-10" />}>
          <ShopControls filters={filters} sizeOptions={sizes} resultCount={visible.length} />
        </Suspense>

        <div className="mt-6 lg:mt-0 lg:col-start-2 lg:row-start-2">
          {visible.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
              {visible.map((product, i) => (
                <ProductCard key={product.id} product={product} priority={i < 4} />
              ))}
            </div>
          ) : (
            <div className="rounded-card border border-ink-200 bg-ink-50 px-6 py-16 text-center">
              <PackageSearch className="mx-auto size-8 text-ink-400" />
              <p className="mt-3 font-semibold text-ink-900">Nothing matches those filters</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-600">
                Try removing a size or widening the price range. If you are after something
                specific, message us on WhatsApp and we will check whether we can get it.
              </p>
              <Link href="/shop" className={buttonStyles({ variant: "outline", className: "mt-5" })}>
                Clear filters
              </Link>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
