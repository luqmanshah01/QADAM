import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * WHERE UPLOADED PHOTOS GO
 *
 * On your own computer, into `public/products`. That does not work once the
 * site is hosted: on Vercel and most other hosts the application folder is
 * read-only, and anything written to it disappears on the next deploy. A photo
 * upload would appear to succeed and then quietly vanish.
 *
 * So this file has two modes, chosen by whether Cloudinary is configured:
 *
 *   No CLOUDINARY_* variables -> save to public/ (development)
 *   CLOUDINARY_* variables set -> upload to Cloudinary (production)
 *
 * Cloudinary's free tier is generous enough for a shop this size and works
 * from Pakistan without a card. Uploading unsigned means no secret needs to
 * live in the browser.
 */

export type StoredImage = { url: string; bytes: number };

export function usingCloudStorage(): boolean {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_UPLOAD_PRESET);
}

/** Saves next to the site's own files. Development only. */
async function saveLocally(image: Buffer): Promise<StoredImage> {
  /*
    The filename is random, never taken from the upload. A name supplied by a
    browser can contain "../" and be used to write outside this folder.
  */
  const filename = `${randomBytes(8).toString("hex")}.jpg`;
  const directory = path.join(process.cwd(), "public", "products");

  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), image);

  return { url: `/products/${filename}`, bytes: image.length };
}

/** Uploads to Cloudinary. Used whenever it is configured. */
async function saveToCloudinary(image: Buffer): Promise<StoredImage> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const preset = process.env.CLOUDINARY_UPLOAD_PRESET;

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(image)], { type: "image/jpeg" }));
  form.append("upload_preset", preset as string);
  form.append("folder", "qadam/products");

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Cloudinary refused the upload: ${response.status} ${detail.slice(0, 200)}`);
  }

  const result = (await response.json()) as { secure_url: string; bytes: number };
  return { url: result.secure_url, bytes: result.bytes };
}

export async function storeProductImage(image: Buffer): Promise<StoredImage> {
  return usingCloudStorage() ? saveToCloudinary(image) : saveLocally(image);
}
