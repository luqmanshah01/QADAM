import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { db } from "@/lib/db";

/**
 * AUTHENTICATION — proving who somebody is
 * AUTHORISATION  — deciding what they are allowed to do
 *
 * Two different questions, and it matters that they stay separate. Being
 * logged in (authentication) does not by itself mean you may change an order's
 * status (authorisation).
 *
 * How a login works here:
 *
 *   1. Email and password are checked. If correct, we create a Session row
 *      holding a long random token.
 *   2. That token is sent back as an httpOnly cookie. httpOnly means no
 *      JavaScript on the page can read it, so a script injected into the site
 *      cannot steal the login.
 *   3. Every later request carries the cookie. We look the token up, and that
 *      tells us who is asking.
 *
 * The session lives in the database rather than inside the cookie itself, so
 * deleting the row logs somebody out instantly. A self-contained token would
 * stay valid until it expired, no matter what we did.
 */

const COOKIE_NAME = "qadam_session";
const SESSION_DAYS = 7;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

/** Creates a session for a user and sets the cookie. */
export async function createSession(userId: string) {
  // 32 random bytes — far too large a space to guess a valid token.
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({ data: { token, userId, expiresAt } });

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true, // JavaScript cannot read it
    sameSite: "lax", // not sent from other websites, which blocks CSRF
    secure: process.env.NODE_ENV === "production", // HTTPS only once live
    path: "/",
    expires: expiresAt,
  });

  return token;
}

/** Reads the cookie and returns whoever is logged in, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session) return null;

  // An expired session is no session. Tidy it away while we are here.
  if (session.expiresAt < new Date()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };
}

/** Ends the current session, both in the database and in the browser. */
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;

  if (token) {
    await db.session.deleteMany({ where: { token } });
  }

  jar.delete(COOKIE_NAME);
}

/**
 * AUTHORISATION gate for admin-only endpoints.
 *
 * Returns the user, or null if they are not an admin. Every admin endpoint
 * calls this first. Hiding a button in the interface is not protection — the
 * URL is still there for anyone who types it.
 */
export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return null;
  return user;
}
