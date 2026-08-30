import { z } from "zod";

import { normalizePhone } from "@/lib/checkout";
import { site } from "@/lib/site";

/**
 * INPUT RULES
 *
 * These describe exactly what each endpoint will accept. They are the server's
 * own rules, not a copy of the website's — the browser's checks are a courtesy
 * to honest customers, while these are what actually protect the shop.
 */

/** A Pakistani mobile number, stored in one canonical form however it was typed. */
const phoneField = z
  .string()
  .trim()
  .min(1, "We need a mobile number so the rider can call you.")
  .transform((value, ctx) => {
    const normalised = normalizePhone(value);
    if (!normalised) {
      ctx.addIssue({
        code: "custom",
        message: "That does not look like a Pakistani mobile number.",
      });
      return z.NEVER;
    }
    return normalised;
  });

export const placeOrderSchema = z.object({
  name: z.string().trim().min(3, "Please enter your full name.").max(80),
  phone: phoneField,
  address: z
    .string()
    .trim()
    .min(10, "Please give the full address — house or shop number, street and area.")
    .max(300),
  city: z.enum(site.cities, "We do not deliver to that city yet."),
  landmark: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),

  /*
    The browser sends only which variant and how many. It does NOT send prices
    or a total — those are worked out here from the database. Trusting a total
    from the browser would let anyone buy the whole shop for one rupee.
  */
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1, "Your cart is empty.")
    .max(20, "That is too many items for one order. Please split it."),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(3, "Please enter your full name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  /*
    Eight characters minimum, and nothing else.

    Rules demanding a capital, a number and a symbol mostly produce
    "Password1!" and a sticky note. Length is what actually makes a password
    hard to guess.
  */
  password: z.string().min(8, "Use at least 8 characters.").max(200),
  phone: phoneField.optional(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(3, "Please enter your full name.").max(80),
  phone: phoneField.optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(60).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "Use at least 8 characters.").max(200),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(1, "Enter your order number."),
  phone: phoneField,
});

/** The statuses an admin is allowed to move an order to. */
export const updateOrderSchema = z.object({
  status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled", "returned"]),
  isVerified: z.boolean().optional(),
  courierName: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(60).optional(),
});

/* ------------------------------------------------------------------ */
/* Product management                                                   */
/* ------------------------------------------------------------------ */

/** URL-safe: lowercase letters, numbers and hyphens only. */
const slugField = z
  .string()
  .trim()
  .min(3, "The web address needs at least 3 characters.")
  .max(80)
  .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only — no spaces.");

const variantField = z.object({
  /** Present when editing an existing variant, absent when adding a new one. */
  id: z.string().optional(),
  size: z.string().trim().min(1, "Every variant needs a size.").max(10),
  colour: z.string().trim().min(1, "Every variant needs a colour.").max(30),
  stock: z.number().int().min(0, "Stock cannot be negative.").max(100000),
  sku: z.string().trim().min(1, "Every variant needs its own product code.").max(60),
});

export const productSchema = z
  .object({
    slug: slugField,
    title: z.string().trim().min(3, "Give the product a name.").max(120),
    description: z.string().trim().min(10, "Write at least a sentence of description.").max(4000),
    category: z.enum(["shoes", "clothes"]),
    price: z.number().int().min(1, "The price must be at least Rs 1.").max(10_000_000),
    compareAtPrice: z.number().int().min(0).max(10_000_000).nullable().optional(),
    costPrice: z.number().int().min(0, "Cost price cannot be negative.").max(10_000_000),
    sku: z.string().trim().min(1, "Give the product a code.").max(60),
    isActive: z.boolean().default(true),
    images: z.array(z.string().trim().min(1)).min(1, "Add at least one photo.").max(8),
    variants: z.array(variantField).min(1, "Add at least one size."),
  })
  .refine(
    (data) =>
      data.compareAtPrice === null ||
      data.compareAtPrice === undefined ||
      data.compareAtPrice === 0 ||
      data.compareAtPrice > data.price,
    {
      message: "The 'was' price must be higher than the selling price, or left empty.",
      path: ["compareAtPrice"],
    },
  )
  .refine(
    (data) => new Set(data.variants.map((v) => `${v.size}|${v.colour}`)).size === data.variants.length,
    { message: "The same size and colour appears twice.", path: ["variants"] },
  )
  .refine((data) => new Set(data.variants.map((v) => v.sku)).size === data.variants.length, {
    message: "Two variants share the same product code.",
    path: ["variants"],
  });

export type ProductInput = z.infer<typeof productSchema>;

/**
 * Adjusting stock without touching anything else — the most frequent edit by
 * far, so it gets its own small endpoint rather than resubmitting the product.
 */
export const stockUpdateSchema = z.object({
  variants: z
    .array(z.object({ id: z.string().min(1), stock: z.number().int().min(0).max(100000) }))
    .min(1),
});
