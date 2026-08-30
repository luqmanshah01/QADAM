import { fail, ok, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { productSchema } from "@/lib/validation";

/** GET /api/admin/products/[id] — one product, for the edit form. */
export async function GET(_request: Request, context: RouteContext<"/api/admin/products/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const { id } = await context.params;

  const product = await db.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ colour: "asc" }, { size: "asc" }] },
    },
  });

  if (!product) return fail("Product not found.", 404);

  return ok({ ...product, images: product.images.map((image) => image.url) });
}

/**
 * PUT /api/admin/products/[id] — save changes.
 *
 * Variants are matched by id. A variant that has disappeared from the form is
 * deleted, but only if nothing has ever been ordered in that size — otherwise
 * deleting it would tear a hole in the order history.
 */
export async function PUT(request: Request, context: RouteContext<"/api/admin/products/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const { id } = await context.params;
  const parsed = await parseBody(request, productSchema);
  if (parsed.error) return parsed.error;

  const input = parsed.data;

  const existing = await db.product.findUnique({ where: { id }, include: { variants: true } });
  if (!existing) return fail("Product not found.", 404);

  const clash = await db.product.findFirst({
    where: { id: { not: id }, OR: [{ slug: input.slug }, { sku: input.sku }] },
  });

  if (clash) {
    return fail("Another product already uses that web address or product code.", 409, {
      slug: clash.slug === input.slug ? "Already used by another product." : "",
      sku: clash.sku === input.sku ? "Already used by another product." : "",
    });
  }

  const keptIds = input.variants.map((v) => v.id).filter(Boolean) as string[];
  const removed = existing.variants.filter((v) => !keptIds.includes(v.id));

  const updated = await db.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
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
      },
    });

    // Photos are simple enough to replace wholesale.
    await tx.productImage.deleteMany({ where: { productId: id } });
    await tx.productImage.createMany({
      data: input.images.map((url, position) => ({ productId: id, url, position })),
    });

    for (const variant of removed) {
      const ordered = await tx.orderItem.count({ where: { variantId: variant.id } });

      if (ordered > 0) {
        // Never sold-out-of-history: keep the row, just take it off sale.
        await tx.productVariant.update({ where: { id: variant.id }, data: { stock: 0 } });
      } else {
        await tx.productVariant.delete({ where: { id: variant.id } });
      }
    }

    for (const variant of input.variants) {
      if (variant.id) {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: {
            size: variant.size,
            colour: variant.colour,
            stock: variant.stock,
            sku: variant.sku,
          },
        });
      } else {
        await tx.productVariant.create({
          data: {
            productId: id,
            size: variant.size,
            colour: variant.colour,
            stock: variant.stock,
            sku: variant.sku,
          },
        });
      }
    }

    return tx.product.findUnique({
      where: { id },
      include: { images: { orderBy: { position: "asc" } }, variants: true },
    });
  });

  return ok(updated);
}

/**
 * DELETE /api/admin/products/[id]
 *
 * A product that has never been ordered is removed properly. One that has been
 * ordered is only hidden, because deleting it would break every past order
 * that refers to it.
 */
export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/admin/products/[id]">,
) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const { id } = await context.params;

  const product = await db.product.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } },
  });

  if (!product) return fail("Product not found.", 404);

  if (product._count.orderItems > 0) {
    await db.product.update({ where: { id }, data: { isActive: false } });
    return ok({
      deleted: false,
      hidden: true,
      message:
        "This product has been ordered before, so it was hidden from the shop rather than deleted. Past orders still need it.",
    });
  }

  await db.product.delete({ where: { id } });
  return ok({ deleted: true, hidden: false, message: "Product deleted." });
}
