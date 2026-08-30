import { ok } from "@/lib/api";
import { destroySession } from "@/lib/auth";

/** POST /api/auth/logout — deletes the session row and clears the cookie. */
export async function POST() {
  await destroySession();
  return ok({ loggedOut: true });
}
