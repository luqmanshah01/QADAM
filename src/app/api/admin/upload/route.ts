import sharp from "sharp";

import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { storeProductImage, usingCloudStorage } from "@/lib/storage";

/**
 * POST /api/admin/upload — takes a photo from the admin form and saves it.
 *
 * Every upload is re-encoded through sharp rather than saved as it arrives.
 * That does three jobs at once:
 *
 *   1. Squares and resizes it, so product cards line up.
 *   2. Compresses it — a 6 MB phone photo becomes about 200 KB, which is the
 *      difference between a page that loads on mobile data and one that does not.
 *   3. Strips whatever the file actually was. A file named "shoe.jpg" that is
 *      really a script cannot survive being decoded and re-encoded as an image.
 *
 * Where the file ends up — the local public folder or Cloudinary — is decided
 * by @/lib/storage, so this endpoint does not change when the site is hosted.
 */

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB before processing
const OUTPUT_SIZE = 1200;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Admin access required.", 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Expected a file upload.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("No file was sent.", 400);

  if (file.size > MAX_BYTES) {
    return fail("That image is larger than 10 MB. Please use a smaller one.", 413);
  }

  if (!ALLOWED.includes(file.type)) {
    return fail("Please upload a JPG, PNG, WEBP or AVIF image.", 415);
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let processed: Buffer;
  try {
    processed = await sharp(buffer)
      .resize(OUTPUT_SIZE, OUTPUT_SIZE, { fit: "cover", position: "attention" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    return fail("That file could not be read as an image.", 400);
  }

  try {
    const stored = await storeProductImage(processed);

    return ok({
      url: stored.url,
      sizeKb: Math.round(stored.bytes / 1024),
      originalKb: Math.round(file.size / 1024),
      storage: usingCloudStorage() ? "cloudinary" : "local",
    });
  } catch (error) {
    console.error("[api/admin/upload] could not store the image:", error);
    return fail("Could not save that image. Please try again.", 500);
  }
}
