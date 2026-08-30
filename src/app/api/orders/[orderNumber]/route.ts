import { fail, ok } from "@/lib/api";
import { normalizePhone } from "@/lib/checkout";
import { findOrderForCustomer } from "@/lib/order-service";

/**
 * GET /api/orders/QD-4821?phone=03001022434 — track an order.
 *
 * The phone number is required. Without it, anyone could count upwards through
 * order numbers and read every customer's name, address and phone number.
 *
 * A wrong phone number gives exactly the same "not found" answer as a wrong
 * order number, on purpose: a different message would confirm which order
 * numbers exist.
 */
export async function GET(request: Request, context: RouteContext<"/api/orders/[orderNumber]">) {
  const { orderNumber } = await context.params;
  const { searchParams } = new URL(request.url);

  const phone = normalizePhone(searchParams.get("phone") ?? "");
  if (!phone) {
    return fail("Please give the mobile number the order was placed with.", 400);
  }

  const order = await findOrderForCustomer(orderNumber, phone);
  if (!order) {
    return fail("No order found with that number and mobile number.", 404);
  }

  return ok(order);
}
