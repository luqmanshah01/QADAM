import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * GET /api/admin/orders — every order, newest first.
 *
 * AUTHORISATION happens on the first line. Being logged in is not enough; the
 * account must have the admin role. Hiding a link in the interface protects
 * nothing, because the URL still exists for anyone who types it.
 */
export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const orders = await db.order.findMany({
    where: status ? { status } : {},
    include: { items: true },
    orderBy: { placedAt: "desc" },
    take: 100,
  });

  const counts = await db.order.groupBy({ by: ["status"], _count: true });

  return ok({
    orders,
    counts: Object.fromEntries(counts.map((row) => [row.status, row._count])),
  });
}
