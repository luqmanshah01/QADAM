import { fail, ok, parseBody } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendPurchaseToMeta } from "@/lib/meta-capi";
import { placeOrder } from "@/lib/order-service";
import { placeOrderSchema } from "@/lib/validation";

/**
 * POST /api/orders — place an order.
 *
 * This is the endpoint that turns a basket into money. It accepts only the
 * items and the delivery details; every price is worked out on the server.
 */
export async function POST(request: Request) {
  const parsed = await parseBody(request, placeOrderSchema);
  if (parsed.error) return parsed.error;

  try {
    // If they happen to be signed in, tie the order to their account.
    const user = await getSessionUser();
    const result = await placeOrder(parsed.data, user?.id);

    if (!result.ok) {
      return fail(result.message, result.status);
    }

    await reportPurchaseToMeta(result.orderNumber, request);

    return ok({ orderNumber: result.orderNumber }, 201);
  } catch (error) {
    console.error("[api/orders] failed to place order:", error);
    return fail("We could not place that order. Please try again.", 500);
  }
}

/**
 * Tells Meta about the sale from the server as well as the browser.
 *
 * The order number doubles as the event id. The confirmation page reports the
 * same Purchase with the same id, and Meta treats the two as one sale — which
 * is the whole point. Without it every order counts twice and every advert
 * looks twice as profitable as it is.
 *
 * Wrapped so that a tracking failure can never affect the order. The sale
 * matters more than the report of it.
 */
async function reportPurchaseToMeta(orderNumber: string, request: Request) {
  try {
    const order = await db.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });

    if (!order) return;

    const cookieHeader = request.headers.get("cookie") ?? "";
    const readCookie = (name: string) =>
      cookieHeader
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${name}=`))
        ?.split("=")[1];

    await sendPurchaseToMeta({
      eventId: order.orderNumber,
      orderNumber: order.orderNumber,
      value: order.total,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      city: order.city,
      contents: order.items.map((item) => ({
        id: item.productId ?? item.titleAtPurchase,
        quantity: item.quantity,
        price: item.priceAtPurchase,
      })),
      clientIp: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
      userAgent: request.headers.get("user-agent") ?? undefined,
      // Meta's own cookies, which greatly improve how many sales it can match.
      fbp: readCookie("_fbp"),
      fbc: readCookie("_fbc"),
    });
  } catch (error) {
    console.error("[api/orders] purchase not reported to Meta:", error);
  }
}
