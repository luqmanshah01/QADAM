import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { site } from "@/lib/site";

/**
 * THE SERVER-SIDE CART
 *
 * The basket now lives in the database instead of only in the browser, which
 * means it follows the customer from their phone to their laptop, and survives
 * clearing browser data.
 *
 * Who a basket belongs to:
 *
 *   - Signed in  -> the user id.
 *   - Signed out -> a random id in a cookie. No account, no sign-up, no
 *                   friction. This is the common case and it has to stay easy,
 *                   because most people arriving from an advert never sign up.
 *
 * When a guest signs in, their guest basket is merged into their account, so
 * nothing is lost by logging in half way through shopping.
 */

const CART_COOKIE = "qadam_cart";
const CART_DAYS = 30;

export type CartOwner = { userId: string | null; sessionId: string | null };

/**
 * Works out whose basket we are looking at, creating a guest id if needed.
 *
 * `createIfMissing` is false for read-only requests, so simply looking at an
 * empty cart does not litter a cookie on every visitor.
 */
export async function getCartOwner(createIfMissing = false): Promise<CartOwner> {
  const user = await getSessionUser();
  if (user) return { userId: user.id, sessionId: null };

  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;

  if (existing) return { userId: null, sessionId: existing };
  if (!createIfMissing) return { userId: null, sessionId: null };

  const sessionId = randomBytes(16).toString("hex");

  jar.set(CART_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_DAYS * 24 * 60 * 60,
  });

  return { userId: null, sessionId };
}

function ownerWhere(owner: CartOwner) {
  return owner.userId ? { userId: owner.userId } : { sessionId: owner.sessionId ?? "__none__" };
}

/**
 * Reads the basket and fills in live prices, photos and stock.
 *
 * Nothing about the product is copied into the cart row — only which variant
 * and how many. So if a price changes overnight, the basket shows the new
 * price rather than yesterday's.
 */
export async function getCart(owner: CartOwner) {
  if (!owner.userId && !owner.sessionId) {
    return { lines: [], count: 0, subtotal: 0, delivery: 0, total: 0, amountToFreeDelivery: site.freeDeliveryOver };
  }

  const rows = await db.cartItem.findMany({
    where: ownerWhere(owner),
    include: {
      variant: true,
      product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } },
    },
    orderBy: { createdAt: "asc" },
  });

  const lines = rows
    // A product taken off sale simply drops out of the basket.
    .filter((row) => row.product.isActive)
    .map((row) => {
      // Never let a saved quantity exceed what is actually left.
      const quantity = Math.max(1, Math.min(row.quantity, row.variant.stock));

      return {
        key: row.variantId,
        productId: row.productId,
        variantId: row.variantId,
        slug: row.product.slug,
        title: row.product.title,
        image: row.product.images[0]?.url ?? "",
        size: row.variant.size,
        colour: row.variant.colour,
        price: row.product.price,
        quantity,
        stock: row.variant.stock,
        lineTotal: row.product.price * quantity,
      };
    })
    .filter((line) => line.stock > 0);

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const qualifiesFree = subtotal >= site.freeDeliveryOver;
  const delivery = lines.length === 0 || qualifiesFree ? 0 : site.deliveryCharge;

  return {
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    delivery,
    total: subtotal + delivery,
    amountToFreeDelivery: qualifiesFree ? 0 : site.freeDeliveryOver - subtotal,
  };
}

/** Adds a variant, or increases it if the basket already holds that size. */
export async function addToCart(owner: CartOwner, variantId: string, quantity: number) {
  const variant = await db.productVariant.findUnique({
    where: { id: variantId },
    include: { product: true },
  });

  if (!variant) return { ok: false as const, status: 404, message: "That item no longer exists." };
  if (!variant.product.isActive) {
    return { ok: false as const, status: 409, message: "That product is no longer on sale." };
  }
  if (variant.stock === 0) {
    return { ok: false as const, status: 409, message: "That size is sold out." };
  }

  const existing = await db.cartItem.findFirst({ where: { ...ownerWhere(owner), variantId } });

  if (existing) {
    await db.cartItem.update({
      where: { id: existing.id },
      // Capped at stock, so the basket can never promise more than exists.
      data: { quantity: Math.min(variant.stock, existing.quantity + quantity) },
    });
  } else {
    await db.cartItem.create({
      data: {
        userId: owner.userId,
        sessionId: owner.sessionId,
        productId: variant.productId,
        variantId,
        quantity: Math.min(variant.stock, quantity),
      },
    });
  }

  return { ok: true as const };
}

/** Sets an exact quantity. Zero removes the line. */
export async function setCartQuantity(owner: CartOwner, variantId: string, quantity: number) {
  if (quantity <= 0) {
    await db.cartItem.deleteMany({ where: { ...ownerWhere(owner), variantId } });
    return { ok: true as const };
  }

  const variant = await db.productVariant.findUnique({ where: { id: variantId } });
  if (!variant) return { ok: false as const, status: 404, message: "That item no longer exists." };

  await db.cartItem.updateMany({
    where: { ...ownerWhere(owner), variantId },
    data: { quantity: Math.min(variant.stock, quantity) },
  });

  return { ok: true as const };
}

export async function removeFromCart(owner: CartOwner, variantId: string) {
  await db.cartItem.deleteMany({ where: { ...ownerWhere(owner), variantId } });
  return { ok: true as const };
}

export async function clearCart(owner: CartOwner) {
  await db.cartItem.deleteMany({ where: ownerWhere(owner) });
  return { ok: true as const };
}

/**
 * Moves a guest basket into an account, called the moment somebody signs in
 * or registers.
 *
 * Without this, a shopper who fills a basket and then signs in watches it
 * empty in front of them — which feels like the shop losing their order.
 * Where the same size appears in both baskets we keep the larger quantity
 * rather than adding them, since the two are usually the same intent
 * expressed twice, not a wish for double.
 */
export async function mergeGuestCartIntoUser(userId: string) {
  const jar = await cookies();
  const sessionId = jar.get(CART_COOKIE)?.value;
  if (!sessionId) return;

  const guestLines = await db.cartItem.findMany({ where: { sessionId } });
  if (guestLines.length === 0) return;

  const userLines = await db.cartItem.findMany({ where: { userId } });

  for (const guestLine of guestLines) {
    const match = userLines.find((line) => line.variantId === guestLine.variantId);

    if (match) {
      await db.cartItem.update({
        where: { id: match.id },
        data: { quantity: Math.max(match.quantity, guestLine.quantity) },
      });
    } else {
      await db.cartItem.update({
        where: { id: guestLine.id },
        data: { userId, sessionId: null },
      });
    }
  }

  // Anything left over was a duplicate that has now been folded in.
  await db.cartItem.deleteMany({ where: { sessionId } });
  jar.delete(CART_COOKIE);
}
