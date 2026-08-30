import { db } from "@/lib/db";
import type { Category, Product } from "@/lib/types";

/**
 * READING THE CATALOGUE FROM THE DATABASE
 *
 * These replace the old functions that read from `src/data/products.ts`. They
 * return exactly the same `Product` shape, which is why the pages using them
 * barely changed — that was the point of agreeing the shape first.
 *
 * `src/data/products.ts` still exists, but only as the source the seed script
 * loads from. Nothing on the website reads it any more.
 */

/**
 * How a product is loaded, so every function returns an identical shape.
 *
 * Deliberately not `as const` — Prisma needs a mutable object here, and
 * freezing it makes TypeScript reject the query.
 */
const productShape = {
  images: { orderBy: { position: "asc" as const } },
  variants: { orderBy: [{ colour: "asc" as const }, { size: "asc" as const }] },
};

type DbProduct = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number;
  sku: string;
  isActive: boolean;
  images: { url: string }[];
  variants: { id: string; size: string; colour: string; stock: number; sku: string }[];
};

/**
 * The order sizes should be shown in.
 *
 * The database sorts text alphabetically, which puts clothing sizes in the
 * order L, M, S, XL — nonsense to a shopper. Shoe sizes are compared as
 * numbers so that 39 comes before 40 rather than after 4.
 */
const CLOTHING_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

function compareSizes(a: string, b: string) {
  const numA = Number(a);
  const numB = Number(b);
  if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;

  const indexA = CLOTHING_ORDER.indexOf(a.toUpperCase());
  const indexB = CLOTHING_ORDER.indexOf(b.toUpperCase());
  if (indexA !== -1 && indexB !== -1) return indexA - indexB;

  return a.localeCompare(b);
}

/** Converts a database row into the Product shape the pages already expect. */
function toProduct(row: DbProduct): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category as Category,
    price: row.price,
    compareAtPrice: row.compareAtPrice ?? undefined,
    costPrice: row.costPrice,
    sku: row.sku,
    isActive: row.isActive,
    images: row.images.map((image) => image.url),
    variants: row.variants
      .map((variant) => ({
        id: variant.id,
        size: variant.size,
        colour: variant.colour,
        stock: variant.stock,
        sku: variant.sku,
      }))
      // Colour first, then size in proper size order rather than alphabetical.
      .sort((a, b) => a.colour.localeCompare(b.colour) || compareSizes(a.size, b.size)),
  };
}

export async function getAllProducts(): Promise<Product[]> {
  const rows = await db.product.findMany({
    where: { isActive: true },
    include: productShape,
    orderBy: { createdAt: "asc" },
  });

  return rows.map(toProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const row = await db.product.findUnique({ where: { slug }, include: productShape });
  if (!row || !row.isActive) return null;
  return toProduct(row);
}

export async function getProductsByCategory(category: Category): Promise<Product[]> {
  const rows = await db.product.findMany({
    where: { isActive: true, category },
    include: productShape,
    orderBy: { createdAt: "asc" },
  });

  return rows.map(toProduct);
}

/** A few products for the "you may also like" row. Never includes itself. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const rows = await db.product.findMany({
    where: { isActive: true, category: product.category, id: { not: product.id } },
    include: productShape,
    take: limit,
  });

  return rows.map(toProduct);
}
