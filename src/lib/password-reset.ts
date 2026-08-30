import { createHash, randomBytes } from "node:crypto";

import { db } from "@/lib/db";

/**
 * FORGOTTEN PASSWORDS
 *
 * The token that goes in the email is random and long. What we store is only a
 * hash of it — the same principle as passwords. If the database were stolen,
 * the rows in it could not be turned back into working reset links.
 *
 * A plain SHA-256 is right here, unlike for passwords. Passwords need a slow
 * hash because people choose guessable ones; a 32-byte random token has no
 * guessable pattern to attack, so speed costs nothing.
 */

const TOKEN_LIFETIME_MINUTES = 60;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a reset token and returns the raw value to put in the email. */
export async function createResetToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");

  // Any older link for this account stops working the moment a new one is made.
  await db.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });

  await db.passwordResetToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_LIFETIME_MINUTES * 60 * 1000),
    },
  });

  return token;
}

export type ResetCheck =
  | { valid: true; userId: string; tokenId: string }
  | { valid: false; reason: "unknown" | "expired" | "used" };

/** Checks a token without consuming it, so the form can be shown or refused. */
export async function checkResetToken(token: string): Promise<ResetCheck> {
  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record) return { valid: false, reason: "unknown" };
  if (record.usedAt) return { valid: false, reason: "used" };
  if (record.expiresAt < new Date()) return { valid: false, reason: "expired" };

  return { valid: true, userId: record.userId, tokenId: record.id };
}

/** Marks a token as spent so the same link cannot be used twice. */
export async function consumeResetToken(tokenId: string) {
  await db.passwordResetToken.update({
    where: { id: tokenId },
    data: { usedAt: new Date() },
  });
}
