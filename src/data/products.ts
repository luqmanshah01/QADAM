import type { Product, ProductVariant } from "@/lib/types";

/**
 * DUMMY PRODUCT DATA
 * ------------------
 * These 12 products are fake. They exist so the whole frontend is clickable
 * before any database exists.
 *
 * When the backend is built, this file gets replaced by a real database query
 * and NOTHING else has to change — because the shape of the data stays the same.
 *
 * Prices are in PKR. `costPrice` is what the supplier charges us; it is never
 * shown to a customer, it is only there so we can calculate profit per order.
 */

const SHOE_SIZES = ["39", "40", "41", "42", "43", "44"];
const CLOTHING_SIZES = ["S", "M", "L", "XL"];

/**
 * Builds every size + colour combination for a product.
 *
 * A product with 6 sizes and 2 colours becomes 12 variants, each with its own
 * stock number. The stock numbers are deliberately uneven so we can see how the
 * site behaves for "only 2 left" and "sold out" while building.
 */
function buildVariants(
  productId: string,
  sizes: string[],
  colours: string[],
  soldOut: string[] = [],
): ProductVariant[] {
  const variants: ProductVariant[] = [];
  let n = 0;

  for (const colour of colours) {
    for (const size of sizes) {
      const key = `${size}/${colour}`;
      // A repeating but fixed pattern: some plentiful, some low, some at zero.
      const pattern = [12, 7, 2, 9, 0, 5, 14, 3];
      const stock = soldOut.includes(key) ? 0 : pattern[n % pattern.length];
      n += 1;

      variants.push({
        id: `${productId}-v${n}`,
        size,
        colour,
        stock,
        sku: `${productId.toUpperCase()}-${colour.slice(0, 3).toUpperCase()}-${size}`,
      });
    }
  }

  return variants;
}

/**
 * Three images per product, living in /public/products.
 *
 * JPEG rather than PNG: a photograph saved as PNG is several megabytes, which
 * is punishing on mobile data. The same photo as JPEG is a few hundred KB and
 * looks identical.
 */
function images(slug: string) {
  return [`/products/${slug}-1.jpg`, `/products/${slug}-2.jpg`, `/products/${slug}-3.jpg`];
}

export const products: Product[] = [
  {
    id: "p01",
    slug: "oxford-leather-derby",
    title: "Oxford Leather Derby",
    description:
      "A clean derby in full-grain leather with a stitched leather sole. Cut on a slightly wider last, so it suits a normal-to-broad Pakistani foot without needing a size up. Comfortable straight out of the box for office wear, nikkah and formal evenings.",
    category: "shoes",
    price: 6850,
    compareAtPrice: 8500,
    costPrice: 4100,
    sku: "QD-SH-001",
    images: images("oxford-leather-derby"),
    variants: buildVariants("p01", SHOE_SIZES, ["Black", "Tan"], ["44/Tan"]),
    isActive: true,
  },
  {
    id: "p02",
    slug: "chelsea-suede-boot",
    title: "Chelsea Suede Boot",
    description:
      "Ankle boot in soft suede with elastic side panels, so it pulls on in one motion. Crepe sole grips well on wet streets. Best worn with chinos or straight-leg denim through the winter months.",
    category: "shoes",
    price: 7900,
    costPrice: 4750,
    sku: "QD-SH-002",
    images: images("chelsea-suede-boot"),
    variants: buildVariants("p02", SHOE_SIZES, ["Brown", "Charcoal"]),
    isActive: true,
  },
  {
    id: "p03",
    slug: "everyday-canvas-sneaker",
    title: "Everyday Canvas Sneaker",
    description:
      "Lightweight canvas upper on a vulcanised rubber sole. Breathable enough for Karachi humidity and cheap enough to treat as a daily shoe. Machine washable on a cold cycle.",
    category: "shoes",
    price: 3450,
    compareAtPrice: 4200,
    costPrice: 1980,
    sku: "QD-SH-003",
    images: images("everyday-canvas-sneaker"),
    variants: buildVariants("p03", SHOE_SIZES, ["White", "Navy", "Olive"]),
    isActive: true,
  },
  {
    id: "p04",
    slug: "runner-mesh-trainer",
    title: "Runner Mesh Trainer",
    description:
      "Engineered mesh upper with a cushioned EVA midsole. Built for walking and gym use rather than serious distance running. Weighs under 300g in size 42.",
    category: "shoes",
    price: 4990,
    costPrice: 2900,
    sku: "QD-SH-004",
    images: images("runner-mesh-trainer"),
    variants: buildVariants("p04", SHOE_SIZES, ["Grey", "Black"]),
    isActive: true,
  },
  {
    id: "p05",
    slug: "peshawari-kaptaan-chappal",
    title: "Peshawari Kaptaan Chappal",
    description:
      "Hand-stitched buffalo leather chappal made in Charsadda. The leather softens and moulds to your foot within a week of wear. Traditional cut, double sole, no break-in blisters.",
    category: "shoes",
    price: 3200,
    costPrice: 1850,
    sku: "QD-SH-005",
    images: images("peshawari-kaptaan-chappal"),
    variants: buildVariants("p05", SHOE_SIZES, ["Tan", "Dark Brown"]),
    isActive: true,
  },
  {
    id: "p06",
    slug: "loafer-slip-on",
    title: "Penny Loafer Slip-On",
    description:
      "Softly structured penny loafer with a padded footbed. Dressy enough for the office, relaxed enough for dinner. Wear with or without socks.",
    category: "shoes",
    price: 5600,
    compareAtPrice: 6900,
    costPrice: 3350,
    sku: "QD-SH-006",
    images: images("loafer-slip-on"),
    variants: buildVariants("p06", SHOE_SIZES, ["Burgundy", "Black"], ["39/Burgundy"]),
    isActive: true,
  },
  {
    id: "p07",
    slug: "oversized-cotton-tee",
    title: "Oversized Cotton Tee",
    description:
      "Heavyweight 220gsm combed cotton with a dropped shoulder and a boxy body. Pre-shrunk, so the fit you get on day one is the fit you keep. Holds its shape after repeated washing.",
    category: "clothes",
    price: 1450,
    costPrice: 720,
    sku: "QD-CL-001",
    images: images("oversized-cotton-tee"),
    variants: buildVariants("p07", CLOTHING_SIZES, ["Black", "Off White", "Sage"]),
    isActive: true,
  },
  {
    id: "p08",
    slug: "washed-denim-jacket",
    title: "Washed Denim Jacket",
    description:
      "Classic trucker jacket in mid-weight 12oz denim with a stonewashed finish. Two chest pockets, adjustable waist tabs. Layers over a hoodie without pulling at the shoulders.",
    category: "clothes",
    price: 5200,
    compareAtPrice: 6500,
    costPrice: 3100,
    sku: "QD-CL-002",
    images: images("washed-denim-jacket"),
    variants: buildVariants("p08", CLOTHING_SIZES, ["Mid Blue", "Black"]),
    isActive: true,
  },
  {
    id: "p09",
    slug: "cotton-kurta",
    title: "Cotton Kurta",
    description:
      "Straight-cut kurta in breathable 100% cotton with side slits and a mandarin collar. Cool through summer, smart enough for Eid. Iron on medium heat while slightly damp.",
    category: "clothes",
    price: 2890,
    costPrice: 1550,
    sku: "QD-CL-003",
    images: images("cotton-kurta"),
    variants: buildVariants("p09", CLOTHING_SIZES, ["White", "Beige", "Charcoal"]),
    isActive: true,
  },
  {
    id: "p10",
    slug: "fleece-hoodie",
    title: "Brushed Fleece Hoodie",
    description:
      "Brushed-back fleece with a double-layer hood and ribbed cuffs that actually stay tight. Warm enough for Lahore winter mornings without being bulky under a jacket.",
    category: "clothes",
    price: 3750,
    costPrice: 2050,
    sku: "QD-CL-004",
    images: images("fleece-hoodie"),
    variants: buildVariants("p10", CLOTHING_SIZES, ["Heather Grey", "Black", "Maroon"]),
    isActive: true,
  },
  {
    id: "p11",
    slug: "slim-chinos",
    title: "Slim Fit Chinos",
    description:
      "Cotton-stretch chinos cut slim through the leg without gripping the thigh. Enough give to sit through a long commute. Hemmed at a 30in inseam; easy to shorten locally.",
    category: "clothes",
    price: 3290,
    compareAtPrice: 3990,
    costPrice: 1900,
    sku: "QD-CL-005",
    images: images("slim-chinos"),
    variants: buildVariants("p11", CLOTHING_SIZES, ["Khaki", "Navy", "Stone"], ["XL/Stone"]),
    isActive: true,
  },
  {
    id: "p12",
    slug: "linen-casual-shirt",
    title: "Linen Casual Shirt",
    description:
      "Half-sleeve shirt in a linen-cotton blend that stays cool but creases far less than pure linen. Relaxed collar, curved hem, wearable tucked or loose.",
    category: "clothes",
    price: 2650,
    costPrice: 1420,
    sku: "QD-CL-006",
    images: images("linen-casual-shirt"),
    variants: buildVariants("p12", CLOTHING_SIZES, ["Sky", "Sand", "Olive"]),
    isActive: true,
  },
];
