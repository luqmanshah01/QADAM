/**
 * Generates placeholder product images into /public/products.
 *
 * These are NOT the real product photos. They exist so the layout can be built
 * and judged at the correct size and shape before any photography arrives.
 * When the real photos are ready, drop them into /public/products using the
 * same filenames and everything updates with no code changes.
 *
 * Run with:  node scripts/generate-placeholders.mjs
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "public", "products");
const DATA_FILE = path.join(ROOT, "src", "data", "products.ts");

const SIZE = 1200;
const IMAGES_PER_PRODUCT = 3;

/** Background pairs, cycled through so neighbouring cards never look identical. */
const PALETTES = [
  ["#efedea", "#ddd9d3"],
  ["#f9ecd2", "#f2d7a3"],
  ["#e8e6e1", "#c3bdb4"],
  ["#f8f7f5", "#e8bd6d"],
  ["#e6e3de", "#a09990"],
  ["#fdf8ef", "#dda343"],
];

/**
 * Reads the slugs and titles straight out of the product data file, so the
 * images can never drift out of sync with the products.
 */
async function readProducts() {
  const source = await readFile(DATA_FILE, "utf8");
  const slugs = [...source.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
  const titles = [...source.matchAll(/title:\s*"([^"]+)"/g)].map((m) => m[1]);

  if (slugs.length === 0) throw new Error("No products found in src/data/products.ts");
  if (slugs.length !== titles.length) {
    throw new Error(`Found ${slugs.length} slugs but ${titles.length} titles — cannot pair them.`);
  }

  return slugs.map((slug, i) => ({ slug, title: titles[i] }));
}

/** Escapes characters that would break the SVG markup. */
function esc(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Splits a title into lines short enough to fit across the image. */
function wrap(text, maxChars = 16) {
  const lines = [];
  let line = "";

  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > maxChars && line) {
      lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  }
  if (line.trim()) lines.push(line.trim());

  return lines;
}

function buildSvg({ title, index, paletteIndex }) {
  const [from, to] = PALETTES[paletteIndex % PALETTES.length];
  const lines = wrap(title);
  const lineHeight = 92;
  const startY = SIZE / 2 - ((lines.length - 1) * lineHeight) / 2;

  const titleMarkup = lines
    .map(
      (line, i) =>
        `<text x="${SIZE / 2}" y="${startY + i * lineHeight}" text-anchor="middle" ` +
        `dominant-baseline="middle" font-family="Segoe UI, Arial, sans-serif" ` +
        `font-size="76" font-weight="700" fill="#1c1a17">${esc(line)}</text>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)"/>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE * 0.34}" fill="#ffffff" opacity="0.45"/>

  ${titleMarkup}

  <text x="${SIZE / 2}" y="${SIZE - 150}" text-anchor="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="600"
        letter-spacing="6" fill="#57514b">PLACEHOLDER IMAGE</text>

  <text x="${SIZE / 2}" y="${SIZE - 95}" text-anchor="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="34" fill="#837b72">
    photo ${index} of ${IMAGES_PER_PRODUCT}
  </text>
</svg>`;
}

/**
 * Bigger placeholders that are not products: the hero banner and the two
 * category tiles. Same idea — correct size and shape, obviously fake.
 */
const SITE_IMAGES = [
  { file: "hero.jpg", width: 2000, height: 1400, title: "Hero Image", sub: "1600 × 1100 or larger", palette: 3 },
  { file: "category-shoes.jpg", width: 1200, height: 1500, title: "Shoes", sub: "category tile", palette: 1 },
  { file: "category-clothes.jpg", width: 1200, height: 1500, title: "Clothes", sub: "category tile", palette: 4 },
];

function buildBannerSvg({ width, height, title, sub, palette }) {
  const [from, to] = PALETTES[palette % PALETTES.length];
  const titleSize = Math.round(Math.min(width, height) * 0.11);
  const subSize = Math.round(titleSize * 0.3);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <circle cx="${width * 0.5}" cy="${height * 0.46}" r="${Math.min(width, height) * 0.3}" fill="#ffffff" opacity="0.35"/>
  <text x="${width / 2}" y="${height * 0.46}" text-anchor="middle" dominant-baseline="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="${titleSize}" font-weight="700"
        fill="#1c1a17">${esc(title)}</text>
  <text x="${width / 2}" y="${height * 0.46 + titleSize * 0.9}" text-anchor="middle" dominant-baseline="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="${subSize}" font-weight="600"
        letter-spacing="4" fill="#57514b">${esc(sub.toUpperCase())}</text>
  <text x="${width / 2}" y="${height - subSize * 2.2}" text-anchor="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="${subSize}" font-weight="600"
        letter-spacing="5" fill="#837b72">PLACEHOLDER IMAGE</text>
</svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const items = await readProducts();

  for (const img of SITE_IMAGES) {
    const jpg = await sharp(Buffer.from(buildBannerSvg(img)))
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();
    await writeFile(path.join(ROOT, "public", img.file), jpg);
  }
  console.log(`Wrote ${SITE_IMAGES.length} site images -> public/`);

  let written = 0;

  for (const [productIndex, { slug, title }] of items.entries()) {
    for (let i = 1; i <= IMAGES_PER_PRODUCT; i++) {
      const svg = buildSvg({
        title,
        index: i,
        paletteIndex: productIndex + i - 1,
      });

      const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
      await writeFile(path.join(OUT_DIR, `${slug}-${i}.jpg`), jpg);
      written += 1;
    }
  }

  console.log(`Wrote ${written} placeholder images for ${items.length} products -> public/products`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
