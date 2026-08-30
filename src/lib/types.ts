/**
 * The shapes of our data.
 *
 * A "type" is just a description of what fields a thing has. It disappears
 * when the code runs — its only job is to catch mistakes while we write code,
 * such as spelling `titel` instead of `title`.
 *
 * These types intentionally match the database tables we planned, so that when
 * the backend arrives, the frontend does not have to change.
 */

export type Category = "shoes" | "clothes";

/**
 * One buyable version of a product: a specific size in a specific colour.
 *
 * This exists because stock is per size, not per product. Shoe size 40 can sell
 * out while size 42 is still full.
 */
export type ProductVariant = {
  id: string;
  /** "40", "41" for shoes — "S", "M", "L", "XL" for clothes. */
  size: string;
  colour: string;
  /** How many of THIS exact size and colour we can still sell. */
  stock: number;
  /** The supplier's code for this exact variant, used when we order from them. */
  sku: string;
};

export type Product = {
  id: string;
  /** Used in the URL: /product/oxford-leather-derby */
  slug: string;
  title: string;
  description: string;
  category: Category;
  /** Selling price in PKR (whole rupees, no decimals). */
  price: number;
  /** The old, higher price. Shown crossed out to display a discount. */
  compareAtPrice?: number;
  /** What the supplier charges us. Never shown to customers — used for profit maths. */
  costPrice: number;
  sku: string;
  /** First image is the main one; the rest fill the gallery on the product page. */
  images: string[];
  variants: ProductVariant[];
  /** Set to false to hide a product without deleting it and breaking old orders. */
  isActive: boolean;
};
