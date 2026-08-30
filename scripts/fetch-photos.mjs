/**
 * Downloads real photographs from Pexels and installs them as the site's
 * product, hero and category images.
 *
 * Pexels photos are free to use commercially and may be modified, with no
 * attribution required. We still record the photographer for each file in
 * public/photo-credits.json, because crediting them is the decent thing to do
 * and it lets us trace where any image came from later.
 *
 * IMPORTANT — these are stock photos, not your supplier's products. They make
 * the site look real while we build. Before going live, product photos must be
 * replaced with pictures of the item the customer will actually receive,
 * otherwise you get refused deliveries on Cash on Delivery.
 *
 * Setup:
 *   Put your key in .env.local as:  PEXELS_API_KEY=your_key_here
 *
 * Usage:
 *   node scripts/fetch-photos.mjs            # everything
 *   node scripts/fetch-photos.mjs hero       # just the hero + category tiles
 *   node scripts/fetch-photos.mjs products   # just the 12 products
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PRODUCT_DIR = path.join(ROOT, "public", "products");
const PUBLIC_DIR = path.join(ROOT, "public");

const IMAGES_PER_PRODUCT = 3;
const PRODUCT_SIZE = 1200; // square, matches the product card and gallery
const JPEG_QUALITY = 82; // visually clean, roughly a fifth of the file size of PNG

/**
 * What to search Pexels for, per product.
 *
 * These are deliberately specific. A vague query like "shoes" returns running
 * tracks and shop interiors; "brown leather derby shoe on white background"
 * returns something that can sit on a product card.
 */
const PRODUCT_QUERIES = {
  "oxford-leather-derby": "brown leather oxford dress shoes",
  "chelsea-suede-boot": "man wearing brown leather boots",
  "everyday-canvas-sneaker": "white canvas sneakers",
  "runner-mesh-trainer": "running shoes sneakers",
  "peshawari-kaptaan-chappal": "mens brown leather sandals",
  "loafer-slip-on": "leather loafers men",
  "oversized-cotton-tee": "man wearing plain black tshirt",
  "washed-denim-jacket": "denim jacket",
  "cotton-kurta": "indian traditional kurta men",
  "fleece-hoodie": "grey hoodie sweatshirt plain",
  "slim-chinos": "man wearing beige chinos",
  "linen-casual-shirt": "linen casual shirt men",
};

/** The three large images that are not products. */
const SITE_IMAGES = [
  {
    file: "hero.jpg",
    query: "man walking city street fashion",
    orientation: "landscape",
    width: 2000,
    height: 1150,
  },
  {
    file: "category-shoes.jpg",
    query: "mens leather shoes pair",
    orientation: "portrait",
    width: 1200,
    height: 1500,
  },
  {
    file: "category-clothes.jpg",
    query: "folded clothes stack neutral",
    orientation: "portrait",
    width: 1200,
    height: 1500,
  },
  {
    file: "about.jpg",
    query: "clothing store interior rail garments",
    orientation: "landscape",
    width: 1800,
    height: 1000,
  },
];

/** Reads PEXELS_API_KEY from the environment or from .env.local. */
async function readApiKey() {
  if (process.env.PEXELS_API_KEY) return process.env.PEXELS_API_KEY.trim();

  try {
    const env = await readFile(path.join(ROOT, ".env.local"), "utf8");
    const match = env.match(/^\s*PEXELS_API_KEY\s*=\s*(.+)\s*$/m);
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  } catch {
    // no .env.local — fall through to the error below
  }

  throw new Error(
    "No Pexels API key found.\n" +
      "Get a free key at https://www.pexels.com/api/ and add this line to .env.local:\n" +
      "  PEXELS_API_KEY=your_key_here",
  );
}

async function search(apiKey, query, { orientation = "square", perPage = 15 } = {}) {
  const url =
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}` +
    `&per_page=${perPage}&orientation=${orientation}`;

  const res = await fetch(url, { headers: { Authorization: apiKey } });

  if (res.status === 401) throw new Error("Pexels rejected the API key (401). Check it is correct.");
  if (res.status === 429) throw new Error("Pexels rate limit hit (429). Wait an hour and re-run.");
  if (!res.ok) throw new Error(`Pexels search failed for "${query}": HTTP ${res.status}`);

  const data = await res.json();
  return data.photos ?? [];
}

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const credits = [];

/** Crops to an exact size, centred, and writes a compressed JPEG. */
async function writeImage(buffer, outPath, width, height) {
  await sharp(buffer)
    .resize(width, height, { fit: "cover", position: "attention" })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toFile(outPath);
}

async function fetchProducts(apiKey, only = []) {
  await mkdir(PRODUCT_DIR, { recursive: true });

  /** Stops the same photograph appearing on two different products. */
  const usedPhotoIds = new Set();

  const entries = Object.entries(PRODUCT_QUERIES).filter(
    ([slug]) => only.length === 0 || only.includes(slug),
  );

  if (only.length > 0 && entries.length === 0) {
    throw new Error(`No product matched: ${only.join(", ")}`);
  }

  for (const [slug, query] of entries) {
    const photos = await search(apiKey, query, { orientation: "square", perPage: 20 });
    const picks = photos.filter((p) => !usedPhotoIds.has(p.id)).slice(0, IMAGES_PER_PRODUCT);

    if (picks.length === 0) {
      console.log(`  ! ${slug}: no photos returned for "${query}" — keeping the placeholder`);
      continue;
    }

    for (const [i, photo] of picks.entries()) {
      usedPhotoIds.add(photo.id);
      const buffer = await download(photo.src.large2x ?? photo.src.large);
      const out = path.join(PRODUCT_DIR, `${slug}-${i + 1}.jpg`);
      await writeImage(buffer, out, PRODUCT_SIZE, PRODUCT_SIZE);

      credits.push({
        file: `products/${slug}-${i + 1}.jpg`,
        photographer: photo.photographer,
        url: photo.url,
      });
    }

    const short = picks.length < IMAGES_PER_PRODUCT ? ` (only ${picks.length} found)` : "";
    console.log(`  ${slug}: ${picks.length} photos${short}`);
  }
}

async function fetchSiteImages(apiKey, only = [], pick = 0) {
  const wanted = SITE_IMAGES.filter((img) => only.length === 0 || only.includes(img.file));

  if (only.length > 0 && wanted.length === 0) {
    throw new Error(`No site image matched: ${only.join(", ")}`);
  }

  for (const img of wanted) {
    const photos = await search(apiKey, img.query, {
      orientation: img.orientation,
      perPage: 10,
    });

    if (photos.length === 0) {
      console.log(`  ! ${img.file}: nothing found for "${img.query}" — keeping the placeholder`);
      continue;
    }

    /*
      `pick` chooses which result to take. The top hit is not always the best
      one, and re-running with a different index is far cheaper than inventing
      yet another search phrase.
    */
    const photo = photos[Math.min(pick, photos.length - 1)];
    const buffer = await download(photo.src.original ?? photo.src.large2x);
    await writeImage(buffer, path.join(PUBLIC_DIR, img.file), img.width, img.height);

    credits.push({ file: img.file, photographer: photo.photographer, url: photo.url });
    console.log(`  ${img.file}: by ${photo.photographer}`);
  }
}

async function main() {
  const apiKey = await readApiKey();
  const what = process.argv[2] ?? "all";

  if (what === "all" || what === "hero") {
    /*
      node scripts/fetch-photos.mjs hero category-shoes.jpg 2
                                        ^ which files      ^ which search result
    */
    const only = (process.argv[3] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const pick = Number(process.argv[4] ?? 0);
    console.log("Site images:");
    await fetchSiteImages(apiKey, only, Number.isFinite(pick) ? pick : 0);
  }

  if (what === "all" || what === "products") {
    /*
      Optional third argument: a comma-separated list of slugs to refetch.
      Search terms rarely land perfectly first time, so being able to redo one
      product without re-downloading the other eleven matters.

        node scripts/fetch-photos.mjs products cotton-kurta,fleece-hoodie
    */
    const only = (process.argv[3] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    console.log("Product images:");
    await fetchProducts(apiKey, only);
  }

  await writeFile(
    path.join(PUBLIC_DIR, "photo-credits.json"),
    `${JSON.stringify({ source: "Pexels", license: "https://www.pexels.com/license/", credits }, null, 2)}\n`,
  );

  console.log(`\nDone. ${credits.length} images written. Credits in public/photo-credits.json`);
}

main().catch((error) => {
  console.error(`\n${error.message}`);
  process.exit(1);
});
