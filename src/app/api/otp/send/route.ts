import { z } from "zod";

import { fail, ok, parseBody } from "@/lib/api";
import { normalizePhone } from "@/lib/checkout";
import { createOtp } from "@/lib/otp";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { sendSms, verificationSms } from "@/lib/sms";

const schema = z.object({ phone: z.string().trim().min(1) });

/**
 * POST /api/otp/send — text a verification code to a number.
 *
 * Two limits apply together: one per phone number (inside `createOtp`) and one
 * per IP address here. The first stops somebody pestering one person with
 * texts; the second stops a script running your SMS bill up across thousands
 * of numbers. Every message costs real money, so both matter.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "otp-send"), 15, 3600);
  if (!limit.allowed) {
    return fail("Too many codes requested. Please try again later.", 429);
  }

  const parsed = await parseBody(request, schema);
  if (parsed.error) return parsed.error;

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) {
    return fail("That does not look like a Pakistani mobile number.", 422, {
      phone: "Enter a number like 0300 1234567.",
    });
  }

  const result = await createOtp(phone);
  if (!result.ok) return fail(result.message, result.status);

  await sendSms(phone, verificationSms(result.code));

  /*
    The code itself is never sent back to the browser — only confirmation that
    a message went out. Returning it would defeat the entire point, since
    anyone could read it from the network tab.
  */
  return ok({ sent: true, phone, message: "We have sent you a 6-digit code." });
}
