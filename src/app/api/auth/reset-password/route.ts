import { z } from "zod";

import { fail, ok, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { checkResetToken, consumeResetToken } from "@/lib/password-reset";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
});

/**
 * POST /api/auth/reset-password — set a new password using an emailed link.
 *
 * Three things happen together, and all three matter:
 *   1. The password changes.
 *   2. The link is marked used, so it cannot be used again.
 *   3. Every existing session is deleted.
 *
 * That third one is the point of a reset. If somebody had got into the
 * account, resetting the password throws them out rather than leaving them
 * signed in alongside the real owner.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "reset"), 10, 900);
  if (!limit.allowed) {
    return fail("Too many attempts. Please wait a few minutes.", 429);
  }

  const parsed = await parseBody(request, schema);
  if (parsed.error) return parsed.error;

  const check = await checkResetToken(parsed.data.token);

  if (!check.valid) {
    const message =
      check.reason === "expired"
        ? "That link has expired. Please ask for a new one."
        : check.reason === "used"
          ? "That link has already been used. Please ask for a new one."
          : "That link is not valid. Please ask for a new one.";

    return fail(message, 400);
  }

  await db.$transaction([
    db.user.update({
      where: { id: check.userId },
      data: { passwordHash: await hashPassword(parsed.data.password) },
    }),
    db.session.deleteMany({ where: { userId: check.userId } }),
  ]);

  await consumeResetToken(check.tokenId);

  return ok({ message: "Password changed. You can sign in with it now." });
}

/** GET /api/auth/reset-password?token=… — is this link still good? */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const check = await checkResetToken(token);

  return ok({ valid: check.valid, reason: check.valid ? null : check.reason });
}
