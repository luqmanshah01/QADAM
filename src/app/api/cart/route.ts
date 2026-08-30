import { z } from "zod";

import { fail, ok, parseBody } from "@/lib/api";
import { addToCart, clearCart, getCart, getCartOwner, setCartQuantity } from "@/lib/cart-service";

const addSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
});

const updateSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(0).max(10),
});

/** GET /api/cart — the current basket, with live prices and stock. */
export async function GET() {
  const owner = await getCartOwner(false);
  return ok(await getCart(owner));
}

/** POST /api/cart — add an item. Creates a guest basket if there isn't one. */
export async function POST(request: Request) {
  const parsed = await parseBody(request, addSchema);
  if (parsed.error) return parsed.error;

  const owner = await getCartOwner(true);
  const result = await addToCart(owner, parsed.data.variantId, parsed.data.quantity);

  if (!result.ok) return fail(result.message, result.status);

  return ok(await getCart(owner));
}

/** PATCH /api/cart — set an exact quantity. Zero removes the line. */
export async function PATCH(request: Request) {
  const parsed = await parseBody(request, updateSchema);
  if (parsed.error) return parsed.error;

  const owner = await getCartOwner(false);
  const result = await setCartQuantity(owner, parsed.data.variantId, parsed.data.quantity);

  if (!result.ok) return fail(result.message, result.status);

  return ok(await getCart(owner));
}

/** DELETE /api/cart — empty the whole basket. */
export async function DELETE() {
  const owner = await getCartOwner(false);
  await clearCart(owner);
  return ok(await getCart(owner));
}
