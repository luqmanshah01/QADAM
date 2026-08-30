import { fail, ok, parseBody } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { mergeGuestCartIntoUser } from "@/lib/cart-service";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

/**
 * POST /api/auth/register — create a customer account.
 *
 * Accounts are entirely optional in this shop. Checkout works without one.
 * An account exists so a returning customer can see their past orders and
 * skip retyping their address, not as a barrier before buying.
 *
 * New accounts are always `customer`. The role is never taken from the
 * request — otherwise anyone could register as an admin.
 */
export async function POST(request: Request) {
  /*
    Twenty per hour from one address, not five.

    Pakistani mobile networks put very large numbers of customers behind a
    single public IP address, so a tight per-IP limit here would block genuine
    buyers on Jazz or Zong who happen to sign up around the same time. Twenty
    still stops a script creating thousands of accounts, which is the actual
    thing being defended against — duplicate emails are rejected separately.
  */
  const limit = rateLimit(clientKey(request, "register"), 20, 3600);
  if (!limit.allowed) {
    return fail("Too many accounts created from here. Please try again later.", 429);
  }

  const parsed = await parseBody(request, registerSchema);
  if (parsed.error) return parsed.error;

  const { name, email, password, phone } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return fail("An account already exists with that email.", 409, {
      email: "Already registered. Try signing in instead.",
    });
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      phone: phone ?? null,
      role: "customer",
    },
  });

  await createSession(user.id);

  // Carry whatever they had in their basket as a guest into their account.
  await mergeGuestCartIntoUser(user.id);

  return ok({ id: user.id, name: user.name, email: user.email, role: user.role }, 201);
}
