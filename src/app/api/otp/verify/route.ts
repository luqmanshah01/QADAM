import { z } from "zod";

import { fail, ok, parseBody } from "@/lib/api";
import { normalizePhone } from "@/lib/checkout";
import { isPhoneVerified, verifyOtp } from "@/lib/otp";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  phone: z.string().trim().min(1),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

/** POST /api/otp/verify — check a code. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "otp-verify"), 30, 900);
  if (!limit.allowed) {
    return fail("Too many attempts. Please wait a few minutes.", 429);
  }

  const parsed = await parseBody(request, schema);
  if (parsed.error) return parsed.error;

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return fail("That does not look like a Pakistani mobile number.", 422);

  const result = await verifyOtp(phone, parsed.data.code);

  if (!result.ok) {
    return fail(result.message, result.status, {
      code:
        result.attemptsLeft !== undefined && result.attemptsLeft > 0
          ? `${result.attemptsLeft} attempts left.`
          : "",
    });
  }

  return ok({ verified: true, phone });
}

/** GET /api/otp/verify?phone=… — is this number already verified? */
export async function GET(request: Request) {
  const phone = normalizePhone(new URL(request.url).searchParams.get("phone") ?? "");
  if (!phone) return ok({ verified: false });

  return ok({ verified: await isPhoneVerified(phone) });
}
