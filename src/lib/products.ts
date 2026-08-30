import type { Product } from "@/lib/types";

/**
 * PRODUCT HELPERS — pure calculations only.
 *
 * Nothing here touches the database or the network. Each function takes
 * products it is handed and works something out, which means the same code
 * runs on the server and in the browser.
 *
 * Loading products is a separate job: `@/lib/catalog` on the server,
 * `/api/products` in the browser.
 */

/** Adds up stock across every size and colour of a product. */
export function totalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}

/** The unique sizes of a product, in the order they were defined. */
export function sizesOf(product: Product): string[] {
  return [...new Set(product.variants.map((v) => v.size))];
}

/** The unique colours of a product. */
export function coloursOf(product: Product): string[] {
  return [...new Set(product.variants.map((v) => v.colour))];
}

/**
 * Finds the one variant matching a size and colour.
 *
 * This is what Add to Cart actually adds. "Oxford Leather Derby" is not
 * buyable — "Oxford Leather Derby, size 42, Black" is.
 */
export function variantFor(product: Product, size: string, colour: string) {
  return product.variants.find((v) => v.size === size && v.colour === colour);
}

/**
 * Which sizes can actually be bought in a given colour.
 *
 * Sizes that exist but are out of stock are still shown — crossed out — rather
 * than hidden. A customer who cannot find their size assumes the shop is badly
 * built; one who sees it struck through understands it sold out.
 */
export function sizeAvailability(product: Product, colour: string) {
  return sizesOf(product).map((size) => ({
    size,
    stock: variantFor(product, size, colour)?.stock ?? 0,
  }));
}

export type StockState = "in-stock" | "low-stock" | "sold-out";

/**
 * Turns a stock number into the message shown to the customer.
 *
 * "Only 2 left" is not decoration — scarcity is the strongest nudge on a
 * product page, and it must be truthful.
 */
export function stockState(product: Product): StockState {
  const total = totalStock(product);
  if (total === 0) return "sold-out";
  if (total <= 5) return "low-stock";
  return "in-stock";
}

/* ------------------------------------------------------------------ */
/* Shop page: filtering and sorting                                     */
/* ------------------------------------------------------------------ */

export type SortOption = "featured" | "price-asc" | "price-desc";

export const PRICE_BANDS = [
  { id: "under-3000", label: "Under Rs 3,000", min: 0, max: 2999 },
  { id: "3000-5000", label: "Rs 3,000 – 5,000", min: 3000, max: 5000 },
  { id: "over-5000", label: "Over Rs 5,000", min: 5001, max: Infinity },
] as const;

export type ShopFilters = {
  sizes: string[];
  price: string | null;
  sort: SortOption;
};

/**
 * Collects the sizes that actually exist in a set of products, kept apart by
 * type. Offering "XL" on a page of shoes makes a filter look broken.
 */
export function sizeOptions(list: Product[]) {
  const shoes: string[] = [];
  const clothes: string[] = [];

  for (const product of list) {
    const target = product.category === "shoes" ? shoes : clothes;
    for (const size of sizesOf(product)) {
      if (!target.includes(size)) target.push(size);
    }
  }

  return { shoes, clothes };
}

/**
 * Applies the chosen filters and sorting.
 *
 * A size filter matches only if that size is genuinely buyable — a product
 * whose size 42 sold out should not appear under "42", or the customer clicks
 * through and finds they cannot buy it.
 */
export function filterAndSort(list: Product[], filters: ShopFilters): Product[] {
  let result = [...list];

  if (filters.sizes.length > 0) {
    result = result.filter((product) =>
      product.variants.some((v) => filters.sizes.includes(v.size) && v.stock > 0),
    );
  }

  if (filters.price) {
    const band = PRICE_BANDS.find((b) => b.id === filters.price);
    if (band) {
      result = result.filter((p) => p.price >= band.min && p.price <= band.max);
    }
  }

  if (filters.sort === "price-asc") result.sort((a, b) => a.price - b.price);
  if (filters.sort === "price-desc") result.sort((a, b) => b.price - a.price);

  return result;
}

/** Turns the URL's query string into filters the functions above understand. */
export function parseFilters(
  searchParams: Record<string, string | string[] | undefined>,
): ShopFilters {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const sort = read("sort");

  return {
    sizes: (read("size") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    price: read("price") ?? null,
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "featured",
  };
}
