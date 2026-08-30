import { fail, ok, parseBody } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { profileSchema } from "@/lib/validation";

/** GET /api/account/profile — the signed-in customer's saved details. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);

  const account = await db.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      role: true,
      createdAt: true,
    },
  });

  return ok(account);
}

/**
 * PATCH /api/account/profile — save changes.
 *
 * The email cannot be changed here, because it identifies the account. The
 * role cannot be changed here either, for the obvious reason.
 */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);

  const parsed = await parseBody(request, profileSchema);
  if (parsed.error) return parsed.error;

  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone ?? null,
      address: parsed.data.address || null,
      city: parsed.data.city || null,
    },
    select: { id: true, name: true, email: true, phone: true, address: true, city: true },
  });

  return ok(updated);
}
