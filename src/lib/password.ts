import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

/**
 * PASSWORDS
 *
 * We never store a password. We store a scrambled version of it — a hash — and
 * scrambling only works one way. If somebody stole the entire database they
 * still could not read anyone's password out of it.
 *
 * Two details that make this safe rather than merely obscure:
 *
 * 1. A random "salt" is mixed into every password before scrambling, and
 *    stored alongside the result. Two people who choose the same password get
 *    completely different hashes, so an attacker cannot crack them in bulk.
 *
 * 2. scrypt is deliberately slow and memory-hungry. That is the point: it
 *    barely matters for one login, but it makes trying millions of guesses
 *    impractical.
 *
 * scrypt is built into Node itself, so this needs no extra package.
 */

const KEY_LENGTH = 64;

/** Scrambles a password for storing. Returns "salt:hash". */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

/**
 * Checks a typed password against a stored hash.
 *
 * The comparison uses `timingSafeEqual` rather than `===`. A normal comparison
 * returns faster when the first character is wrong than when only the last one
 * is, and an attacker who can measure that difference can work a secret out
 * character by character. `timingSafeEqual` always takes the same time.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;

  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  const expected = Buffer.from(hash, "hex");

  if (expected.length !== derived.length) return false;
  return timingSafeEqual(expected, derived);
}
