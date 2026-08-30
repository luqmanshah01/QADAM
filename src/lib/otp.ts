import { createHash, randomInt, timingSafeEqual } from "node:crypto";

import { db } from "@/lib/db";

/**
 * PHONE VERIFICATION
 *
 * A six-digit code, sent by SMS, proving the customer holds the number they
 * typed. On Cash on Delivery this is the difference between a real order and a
 * parcel that travels to an address, gets refused, and travels back — with the
 * shop paying both journeys.
 */

const CODE_LIFETIME_MINUTES = 10;
/** How long a verification counts for afterwards, so the form is not a race. */
const VERIFIED_WINDOW_MINUTES = 30;
/** Wrong guesses allowed before the code is burned. */
const MAX_ATTEMPTS = 5;
/** Codes that may be requested for one number within the window below. */
const MAX_SENDS = 3;
const SEND_WINDOW_MINUTES = 15;

function hashCode(phone: string, code: string) {
  // The phone is mixed in, so a code for one number cannot be replayed on another.
  return createHash("sha256").update(`${phone}:${code}`).digest("hex");
}

export type SendResult =
  | { ok: true; code: string }
  | { ok: false; status: number; message: string };

/**
 * Creates a code for a number, unless too many have been asked for recently.
 *
 * Returns the code so the caller can send it. It is never returned to the
 * browser — only to the SMS sender.
 */
export async function createOtp(phone: string): Promise<SendResult> {
  const since = new Date(Date.now() - SEND_WINDOW_MINUTES * 60 * 1000);

  const recent = await db.phoneVerification.count({
    where: { phone, createdAt: { gte: since } },
  });

  if (recent >= MAX_SENDS) {
    return {
      ok: false,
      status: 429,
      message: `Too many codes requested for that number. Please wait ${SEND_WINDOW_MINUTES} minutes.`,
    };
  }

  /*
    `randomInt` rather than Math.random. Math.random is predictable enough that
    somebody who has seen a few codes could work out the next one; randomInt
    draws from the operating system's cryptographic randomness.
  */
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

  /*
    Earlier unused codes are EXPIRED, not deleted.

    Deleting them was a real bug: the send limit above counts recent rows for
    this number, so wiping them meant the count never climbed past one and the
    limit did nothing. Expiring them stops the old code working while leaving
    the evidence that a code was already sent.
  */
  await db.phoneVerification.updateMany({
    where: { phone, verifiedAt: null, expiresAt: { gt: new Date() } },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });

  await db.phoneVerification.create({
    data: {
      phone,
      codeHash: hashCode(phone, code),
      expiresAt: new Date(Date.now() + CODE_LIFETIME_MINUTES * 60 * 1000),
    },
  });

  return { ok: true, code };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; status: number; message: string; attemptsLeft?: number };

export async function verifyOtp(phone: string, code: string): Promise<VerifyResult> {
  const record = await db.phoneVerification.findFirst({
    where: { phone, verifiedAt: null },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return { ok: false, status: 400, message: "Ask for a code first." };
  }

  if (record.expiresAt < new Date()) {
    return { ok: false, status: 400, message: "That code has expired. Ask for a new one." };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      message: "Too many wrong attempts. Ask for a new code.",
    };
  }

  const expected = Buffer.from(record.codeHash, "hex");
  const supplied = Buffer.from(hashCode(phone, code.trim()), "hex");

  // Constant-time comparison, so response timing cannot leak the code.
  const matches = expected.length === supplied.length && timingSafeEqual(expected, supplied);

  if (!matches) {
    const updated = await db.phoneVerification.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });

    const attemptsLeft = Math.max(0, MAX_ATTEMPTS - updated.attempts);

    return {
      ok: false,
      status: 400,
      message: attemptsLeft > 0 ? "That code is not right." : "Too many wrong attempts. Ask for a new code.",
      attemptsLeft,
    };
  }

  await db.phoneVerification.update({
    where: { id: record.id },
    data: { verifiedAt: new Date() },
  });

  return { ok: true };
}

/** Was this number verified recently enough to count at checkout? */
export async function isPhoneVerified(phone: string): Promise<boolean> {
  const since = new Date(Date.now() - VERIFIED_WINDOW_MINUTES * 60 * 1000);

  const record = await db.phoneVerification.findFirst({
    where: { phone, verifiedAt: { gte: since } },
  });

  return Boolean(record);
}

/**
 * Whether an order may be refused for having an unverified number.
 *
 * Off by default, and deliberately so: with no SMS provider connected yet,
 * turning it on would stop every order in its tracks. Switch it on in .env the
 * day the provider goes live.
 */
export function otpRequired(): boolean {
  return process.env.OTP_REQUIRED === "1";
}
