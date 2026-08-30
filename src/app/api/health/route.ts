import { fail, ok } from "@/lib/api";
import { db, usingPostgres } from "@/lib/db";
import { metaCapiConfigured } from "@/lib/meta-capi";
import { otpRequired } from "@/lib/otp";
import { usingCloudStorage } from "@/lib/storage";

/**
 * GET /api/health — is the site actually working?
 *
 * Two jobs. A hosting platform pings it to know the site is alive, and it
 * tells you at a glance which production pieces are switched on — the sort of
 * thing that is easy to forget and expensive to discover later, like realising
 * a month in that the Meta Pixel was never configured.
 *
 * It deliberately reveals no secrets: only whether each thing is set up.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    await db.$queryRaw`SELECT 1`;
  } catch (error) {
    console.error("[health] database unreachable:", error);
    return fail("Database unreachable.", 503);
  }

  return ok({
    status: "ok",
    databaseMs: Date.now() - startedAt,
    environment: process.env.NODE_ENV,
    ready: {
      database: usingPostgres ? "postgres" : "sqlite (development only)",
      imageStorage: usingCloudStorage() ? "cloudinary" : "local disk (development only)",
      metaPixel: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID),
      metaConversionsApi: metaCapiConfigured(),
      tiktokPixel: Boolean(process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID),
      smsProvider: Boolean(process.env.SMS_API_KEY),
      emailProvider: Boolean(process.env.RESEND_API_KEY || process.env.SMTP_HOST),
      phoneVerificationEnforced: otpRequired(),
    },
  });
}
