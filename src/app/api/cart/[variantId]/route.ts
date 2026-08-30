import { ok } from "@/lib/api";
import { getCart, getCartOwner, removeFromCart } from "@/lib/cart-service";

/** DELETE /api/cart/[variantId] — remove one line from the basket. */
export async function DELETE(_request: Request, context: RouteContext<"/api/cart/[variantId]">) {
  const { variantId } = await context.params;

  const owner = await getCartOwner(false);
  await removeFromCart(owner, variantId);

  return ok(await getCart(owner));
}
