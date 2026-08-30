import { fail, ok, parseBody } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { mergeGuestCartIntoUser } from "@/lib/cart-service";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

/**
 * POST /api/auth/login
 *
 * Note that a wrong email and a wrong password give the identical answer.
 * Saying "no account with that email" would let anyone test which email
 * addresses are registered, and then attack only those.
 */
export async function POST(request: Request) {
  /*
    Ten attempts per 15 minutes from one address.

    Without this, somebody can try passwords against the admin account as fast
    as their connection allows. Ten is generous for a person who has forgotten
    theirs and useless to a machine working through a word list.
  */
  const limit = rateLimit(clientKey(request, "login"), 10, 900);
  if (!limit.allowed) {
    return fail(
      `Too many sign-in attempts. Please wait ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`,
      429,
    );
  }

  const parsed = await parseBody(request, loginSchema);
  if (parsed.error) return parsed.error;

  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });

  /*
    When the email does not exist we still run a password check against a
    dummy hash. Otherwise this endpoint would answer noticeably faster for
    unknown emails, and that timing difference alone reveals which accounts
    are real.
  */
  const storedHash = user?.passwordHash ?? "0".repeat(32) + ":" + "0".repeat(128);
  const valid = await verifyPassword(password, storedHash);

  if (!user || !valid) {
    return fail("Email or password is incorrect.", 401);
  }

  await createSession(user.id);

  // Carry whatever they had in their basket as a guest into their account.
  await mergeGuestCartIntoUser(user.id);

  return ok({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
}
