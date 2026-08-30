import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { getStats } from "@/lib/stats";

/**
 * GET /api/admin/stats?days=30 — how the shop is actually doing.
 *
 * The calculation lives in `@/lib/stats` so this endpoint and the reports
 * screen cannot drift apart and show different numbers for the same period.
 */
export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  const days = Number(new URL(request.url).searchParams.get("days")) || 30;

  return ok(await getStats(days));
}
