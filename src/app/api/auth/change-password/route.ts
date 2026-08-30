import { fail, ok, parseBody } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { changePasswordSchema } from "@/lib/validation";

/**
 * POST /api/auth/change-password
 *
 * The current password is required even though the user is already signed in.
 * That stops somebody who finds an unlocked laptop from locking the real owner
 * out of their own account.
 *
 * Changing the password also ends every other session — so if someone else was
 * signed in as you, changing your password throws them out.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);

  const parsed = await parseBody(request, changePasswordSchema);
  if (parsed.error) return parsed.error;

  const account = await db.user.findUnique({ where: { id: user.id } });
  if (!account) return fail("Account not found.", 404);

  const correct = await verifyPassword(parsed.data.currentPassword, account.passwordHash);
  if (!correct) {
    return fail("That is not your current password.", 401, {
      currentPassword: "Incorrect password.",
    });
  }

  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(parsed.data.newPassword) },
    }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);

  return ok({ changed: true, message: "Password changed. Please sign in again." });
}
