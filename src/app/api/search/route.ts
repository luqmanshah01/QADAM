import { ok } from "@/lib/api";
import { db } from "@/lib/db";

/**
 * GET /api/search?q=leather
 *
 * Searches product names, descriptions and codes.
 *
 * SQLite's LIKE is already case-insensitive for ordinary letters, so "Leather"
 * and "leather" match without extra work. On PostgreSQL later this needs
 * `mode: "insensitive"` adding — worth remembering at the migration.
 */
export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim();

  // One or two letters would return most of the catalogue, which helps nobody.
  if (query.length < 2) {
    return ok({ query, results: [], message: "Type at least two letters." });
  }

  const products = await db.product.findMany({
    where: {
      isActive: true,
      OR: [
        { title: { contains: query } },
        { description: { contains: query } },
        { sku: { contains: query } },
        { category: { contains: query } },
      ],
    },
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      price: true,
      compareAtPrice: true,
      images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
      variants: { select: { size: true, colour: true, stock: true } },
    },
    take: 40,
  });

  /*
    A word in the title matters far more than the same word buried in a
    description, so title matches are lifted to the top. Without this,
    searching "denim" could put a jacket that merely mentions denim above the
    Washed Denim Jacket itself.
  */
  const lowered = query.toLowerCase();
  const ranked = products
    .map((product) => {
      const title = product.title.toLowerCase();
      const score = title.startsWith(lowered) ? 0 : title.includes(lowered) ? 1 : 2;
      return { product, score };
    })
    .sort((a, b) => a.score - b.score || a.product.title.localeCompare(b.product.title))
    .map(({ product }) => ({
      ...product,
      images: product.images.map((image) => image.url),
      inStock: product.variants.some((v) => v.stock > 0),
    }));

  return ok({ query, results: ranked, count: ranked.length });
}
