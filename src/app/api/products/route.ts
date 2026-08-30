import { ok } from "@/lib/api";
import { db } from "@/lib/db";

/**
 * GET /api/products
 * GET /api/products?category=shoes
 *
 * The public catalogue. Note what is NOT returned: `costPrice`. That is what
 * the supplier charges us, and it must never leave the server — anyone can
 * read what an endpoint sends back.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  const products = await db.product.findMany({
    where: {
      isActive: true,
      ...(category === "shoes" || category === "clothes" ? { category } : {}),
    },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      category: true,
      price: true,
      compareAtPrice: true,
      sku: true,
      images: { select: { url: true }, orderBy: { position: "asc" } },
      variants: { select: { id: true, size: true, colour: true, stock: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return ok(
    products.map((product) => ({
      ...product,
      images: product.images.map((image) => image.url),
    })),
  );
}
