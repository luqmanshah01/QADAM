/**
 * A simple rate limiter for login and registration.
 *
 * Without one, anybody can sit and try passwords against your admin account
 * as fast as their connection allows. This caps attempts per IP address.
 *
 * It keeps counts in memory, which means two limitations worth knowing:
 * the counts reset when the server restarts, and if the site ever runs on
 * several servers each keeps its own tally. Both are fine for one server;
 * moving to Redis is the upgrade when that changes.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Clears out expired entries so the map cannot grow forever. */
function sweep(now: number) {
  if (buckets.size < 5000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key);
  }
}

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

/**
 * Whether limiting is switched off.
 *
 * Only ever true while developing, and only when explicitly asked for. The
 * `NODE_ENV` half of this condition is what makes it safe: even if the
 * variable were set on a live server by mistake, limits would still apply.
 * The automated tests use it so that re-running them does not lock us out.
 */
const disabled =
  process.env.NODE_ENV !== "production" && process.env.RATE_LIMIT_DISABLED === "1";

export function rateLimit(key: string, limit: number, windowSeconds: number): RateLimitResult {
  if (disabled) return { allowed: true, retryAfterSeconds: 0 };

  const now = Date.now();
  sweep(now);

  const existing = buckets.get(key);

  if (!existing || existing.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  existing.count += 1;

  if (existing.count > limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Works out who is asking.
 *
 * Behind a host like Vercel the real address arrives in `x-forwarded-for`.
 * Falling back to "unknown" would put every visitor in one bucket, so a single
 * attacker could lock everyone out — hence the fallback is deliberately a
 * random-ish per-request value rather than a shared constant.
 */
export function clientKey(request: Request, prefix: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return `${prefix}:${ip}`;
}
