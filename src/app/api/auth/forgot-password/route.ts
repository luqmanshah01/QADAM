import { z } from "zod";

import { fail, ok, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { passwordResetMail, sendMail } from "@/lib/mailer";
import { createResetToken } from "@/lib/password-reset";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

/**
 * POST /api/auth/forgot-password
 *
 * The reply is always the same, whether or not that email has an account.
 *
 * That is not vagueness for its own sake. If this endpoint said "no account
 * with that email", anybody could feed it a list of addresses and learn which
 * of your customers are registered — and then attack only those. So the
 * message is identical either way, and the email is simply not sent when
 * there is nobody to send it to.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "forgot"), 5, 900);
  if (!limit.allowed) {
    return fail("Too many requests. Please wait a few minutes and try again.", 429);
  }

  const parsed = await parseBody(request, schema);
  if (parsed.error) return parsed.error;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });

  if (user) {
    const token = await createResetToken(user.id);

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ??
      request.headers.get("origin") ??
      "http://localhost:3000";

    await sendMail(passwordResetMail(user.email, `${origin}/account/reset/${token}`));
  }

  return ok({
    message:
      "If that email has an account, a reset link is on its way. Check your inbox and your spam folder.",
  });
}
