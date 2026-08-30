import { fail, ok } from "@/lib/api";
import { db } from "@/lib/db";

/** GET /api/products/oxford-leather-derby — one product with its variants. */
export async function GET(_request: Request, context: RouteContext<"/api/products/[slug]">) {
  const { slug } = await context.params;

  const product = await db.product.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      category: true,
      price: true,
      compareAtPrice: true,
      sku: true,
      isActive: true,
      images: { select: { url: true }, orderBy: { position: "asc" } },
      variants: {
        select: { id: true, size: true, colour: true, stock: true },
        orderBy: [{ colour: "asc" }, { size: "asc" }],
      },
    },
  });

  if (!product || !product.isActive) {
    return fail("Product not found.", 404);
  }

  return ok({ ...product, images: product.images.map((image) => image.url) });
}
