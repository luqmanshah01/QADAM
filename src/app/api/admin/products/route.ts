import { fail, ok, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { productSchema } from "@/lib/validation";

/**
 * GET /api/admin/products — every product, including hidden ones.
 *
 * Unlike the public endpoint this returns `costPrice`, because the owner needs
 * to see the margin. That is exactly why it is behind an admin check.
 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const products = await db.product.findMany({
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ colour: "asc" }, { size: "asc" }] },
      _count: { select: { orderItems: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return ok(
    products.map((product) => ({
      ...product,
      images: product.images.map((image) => image.url),
      totalStock: product.variants.reduce((sum, v) => sum + v.stock, 0),
      timesOrdered: product._count.orderItems,
    })),
  );
}

/** POST /api/admin/products — add a new product with its sizes and photos. */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const parsed = await parseBody(request, productSchema);
  if (parsed.error) return parsed.error;

  const input = parsed.data;

  // Friendly errors rather than a raw database constraint failure.
  const clash = await db.product.findFirst({
    where: { OR: [{ slug: input.slug }, { sku: input.sku }] },
  });

  if (clash) {
    return fail("A product already uses that web address or product code.", 409, {
      slug: clash.slug === input.slug ? "Already used by another product." : "",
      sku: clash.sku === input.sku ? "Already used by another product." : "",
    });
  }

  const product = await db.product.create({
    data: {
      slug: input.slug,
      title: input.title,
      description: input.description,
      category: input.category,
      price: input.price,
      compareAtPrice: input.compareAtPrice || null,
      costPrice: input.costPrice,
      sku: input.sku,
      isActive: input.isActive,
      images: { create: input.images.map((url, position) => ({ url, position })) },
      variants: {
        create: input.variants.map((v) => ({
          size: v.size,
          colour: v.colour,
          stock: v.stock,
          sku: v.sku,
        })),
      },
    },
    include: { images: true, variants: true },
  });

  return ok(product, 201);
}
