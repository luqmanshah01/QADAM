import { fail, ok, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateOrderSchema } from "@/lib/validation";

/**
 * PATCH /api/admin/orders/QD-4821 — move an order along.
 *
 * Cancelling puts the stock back. Without that, every cancelled order would
 * quietly shrink the shop's stock until the site claimed to be sold out of
 * things sitting in the box.
 */
export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/orders/[orderNumber]">,
) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const { orderNumber } = await context.params;
  const parsed = await parseBody(request, updateOrderSchema);
  if (parsed.error) return parsed.error;

  const order = await db.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: { items: true },
  });

  if (!order) return fail("Order not found.", 404);

  const cancelling =
    (parsed.data.status === "cancelled" || parsed.data.status === "returned") &&
    order.status !== "cancelled" &&
    order.status !== "returned";

  const updated = await db.$transaction(async (tx) => {
    if (cancelling) {
      for (const item of order.items) {
        if (!item.variantId) continue;
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.isVerified !== undefined && { isVerified: parsed.data.isVerified }),
        ...(parsed.data.courierName !== undefined && { courierName: parsed.data.courierName }),
        ...(parsed.data.trackingNumber !== undefined && {
          trackingNumber: parsed.data.trackingNumber,
        }),
      },
      include: { items: true },
    });
  });

  return ok({ order: updated, stockRestored: cancelling });
}
