import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * GET /api/account/orders — the signed-in customer's own orders.
 *
 * Scoped to their user id, so there is no way to ask for somebody else's.
 * It also picks up orders placed as a guest with the same phone number, which
 * is what people expect after they finally create an account.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);

  const account = await db.user.findUnique({ where: { id: user.id } });

  const orders = await db.order.findMany({
    where: {
      OR: [
        { userId: user.id },
        ...(account?.phone ? [{ customerPhone: account.phone }] : []),
      ],
    },
    include: { items: true },
    orderBy: { placedAt: "desc" },
    take: 50,
  });

  return ok(orders);
}
