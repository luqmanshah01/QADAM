import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

/** GET /api/auth/me — who is logged in, if anyone. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail("Not signed in.", 401);
  return ok(user);
}
