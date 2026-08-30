import { db } from "@/lib/db";
import { isPhoneVerified, otpRequired } from "@/lib/otp";
import { site } from "@/lib/site";
import type { PlaceOrderInput } from "@/lib/validation";

/**
 * BUSINESS LOGIC — placing an order
 *
 * This is the most important function in the shop, and the one with the most
 * ways to lose money. It is responsible for four things:
 *
 *   1. Working out the price itself, never trusting the browser.
 *   2. Refusing to sell stock that is not there.
 *   3. Taking the stock and creating the order as one single step, so the two
 *      can never disagree.
 *   4. Turning away obvious fake orders before they cost a delivery.
 */

/** Orders allowed from one phone number in a day before we stop taking them. */
const MAX_ORDERS_PER_PHONE_PER_DAY = 3;

export type PlaceOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; status: number; message: string };

/** Builds a short reference a customer can read out on the phone. */
function buildOrderNumber() {
  return `QD-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * Works out what an order costs, from the database.
 *
 * The browser sends only which variant and how many. Every rupee is calculated
 * here from prices the shop controls. If the browser sent the total, anyone
 * could edit it and buy the whole shop for one rupee.
 */
export function calculateTotals(lines: { price: number; quantity: number }[]) {
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const deliveryCharge = subtotal >= site.freeDeliveryOver ? 0 : site.deliveryCharge;

  return { subtotal, deliveryCharge, total: subtotal + deliveryCharge };
}

export async function placeOrder(
  input: PlaceOrderInput,
  /** Set when the customer was signed in, so the order shows in their history. */
  userId?: string | null,
): Promise<PlaceOrderResult> {
  /*
    FAKE-ORDER GUARD
    A refused Cash-on-Delivery parcel costs the delivery out and the delivery
    back, with nothing collected. Somebody placing order after order from one
    number is the cheapest kind of attack to run and the most expensive to
    absorb, so we cap it.
  */
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentOrders = await db.order.count({
    where: { customerPhone: input.phone, placedAt: { gte: since }, status: { not: "cancelled" } },
  });

  if (recentOrders >= MAX_ORDERS_PER_PHONE_PER_DAY) {
    return {
      ok: false,
      status: 429,
      message:
        "You already have several orders placed today. Please message us on WhatsApp so we can confirm them before adding another.",
    };
  }

  /*
    PHONE VERIFICATION
    Recorded on every order either way, so the admin panel can show which
    parcels were confirmed by SMS before dispatch. Whether an unverified order
    is refused outright is controlled by OTP_REQUIRED — off until an SMS
    provider is connected, because turning it on beforehand would stop every
    order in its tracks.
  */
  const phoneVerified = await isPhoneVerified(input.phone);

  if (!phoneVerified && otpRequired()) {
    return {
      ok: false,
      status: 403,
      message: "Please verify your mobile number before placing the order.",
    };
  }

  // Look up every variant being bought, along with its product and main image.
  const variantIds = input.items.map((item) => item.variantId);
  const variants = await db.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: {
      product: {
        include: { images: { orderBy: { position: "asc" }, take: 1 } },
      },
    },
  });

  if (variants.length !== new Set(variantIds).size) {
    return { ok: false, status: 400, message: "One of those items is no longer available." };
  }

  // Build the order lines using prices from the database.
  const lines = input.items.map((item) => {
    const variant = variants.find((v) => v.id === item.variantId)!;
    return {
      variant,
      quantity: item.quantity,
      price: variant.product.price,
    };
  });

  // Refuse before taking payment if anything is short or inactive.
  for (const line of lines) {
    if (!line.variant.product.isActive) {
      return {
        ok: false,
        status: 409,
        message: `${line.variant.product.title} is no longer on sale.`,
      };
    }
    if (line.variant.stock < line.quantity) {
      return {
        ok: false,
        status: 409,
        message: `${line.variant.product.title} in size ${line.variant.size} only has ${line.variant.stock} left.`,
      };
    }
  }

  const { subtotal, deliveryCharge, total } = calculateTotals(lines);

  /*
    Everything below happens inside one transaction.

    A transaction means all of it succeeds or none of it does. Without one, the
    stock could be taken and then the order fail to save — the shop would
    believe it had sold twelve pairs it still has in the box.
  */
  try {
    const orderNumber = await db.$transaction(async (tx) => {
      for (const line of lines) {
        /*
          Take the stock with the stock level itself as a condition.

          Two customers can click Buy in the same second. If we checked the
          stock and then subtracted it as two separate steps, both would pass
          the check and the last pair would be sold twice. Making the database
          do the check and the subtraction together means the second one
          affects no rows, and we can tell.
        */
        const claimed = await tx.productVariant.updateMany({
          where: { id: line.variant.id, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });

        if (claimed.count === 0) {
          throw new Error(`OUT_OF_STOCK:${line.variant.product.title}`);
        }
      }

      // Order numbers are short and random, so collisions are possible.
      let number = buildOrderNumber();
      for (let attempt = 0; attempt < 5; attempt++) {
        const clash = await tx.order.findUnique({ where: { orderNumber: number } });
        if (!clash) break;
        number = buildOrderNumber();
      }

      await tx.order.create({
        data: {
          orderNumber: number,
          userId: userId ?? null,
          status: "pending",
          customerName: input.name,
          customerPhone: input.phone,
          address: input.address,
          city: input.city,
          landmark: input.landmark || null,
          notes: input.notes || null,
          subtotal,
          deliveryCharge,
          total,
          paymentMethod: "cod",
          isVerified: phoneVerified,
          items: {
            create: lines.map((line) => ({
              productId: line.variant.productId,
              variantId: line.variant.id,
              titleAtPurchase: line.variant.product.title,
              sizeAtPurchase: line.variant.size,
              colourAtPurchase: line.variant.colour,
              imageAtPurchase: line.variant.product.images[0]?.url ?? "",
              priceAtPurchase: line.price,
              costAtPurchase: line.variant.product.costPrice,
              quantity: line.quantity,
            })),
          },
        },
      });

      return number;
    });

    return { ok: true, orderNumber };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message.startsWith("OUT_OF_STOCK:")) {
      return {
        ok: false,
        status: 409,
        message: `${message.split(":")[1]} sold out while you were checking out. Please try again.`,
      };
    }

    throw error;
  }
}

/**
 * Finds an order for a customer.
 *
 * The phone number is required as well as the order number. Otherwise anyone
 * could walk through QD-1000, QD-1001, QD-1002 and read other people's names
 * and addresses.
 */
export async function findOrderForCustomer(orderNumber: string, phone: string) {
  const order = await db.order.findUnique({
    where: { orderNumber: orderNumber.trim().toUpperCase() },
    include: { items: true },
  });

  if (!order || order.customerPhone !== phone) return null;
  return order;
}
