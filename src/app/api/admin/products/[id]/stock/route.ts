import { fail, ok, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { stockUpdateSchema } from "@/lib/validation";

/**
 * PATCH /api/admin/products/[id]/stock
 *
 * Adjusting stock is by far the most frequent edit — a delivery arrives from
 * the supplier and six sizes change. Its own endpoint means that can be done
 * without resubmitting the whole product and risking an accidental edit to the
 * price or description.
 */
export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/products/[id]/stock">,
) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const { id } = await context.params;
  const parsed = await parseBody(request, stockUpdateSchema);
  if (parsed.error) return parsed.error;

  const owned = await db.productVariant.findMany({
    where: { productId: id },
    select: { id: true },
  });
  const ownedIds = new Set(owned.map((v) => v.id));

  // Refuse the whole request if any variant belongs to a different product.
  const stray = parsed.data.variants.find((v) => !ownedIds.has(v.id));
  if (stray) return fail("One of those sizes does not belong to this product.", 400);

  await db.$transaction(
    parsed.data.variants.map((v) =>
      db.productVariant.update({ where: { id: v.id }, data: { stock: v.stock } }),
    ),
  );

  const variants = await db.productVariant.findMany({
    where: { productId: id },
    orderBy: [{ colour: "asc" }, { size: "asc" }],
  });

  return ok({ variants, totalStock: variants.reduce((sum, v) => sum + v.stock, 0) });
}
