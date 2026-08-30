import { createHash } from "node:crypto";

/**
 * META CONVERSIONS API — the server half
 *
 * The browser pixel misses a large share of sales: ad blockers, iOS privacy
 * settings, a tab closed before the script finished. Sending the same Purchase
 * from our server as well recovers most of that, which directly improves how
 * well Facebook can find more buyers like yours.
 *
 * Both reports carry the same `eventId`, so Meta recognises them as one sale.
 * Without that, every order is counted twice and every advert looks twice as
 * profitable as it really is — the most expensive mistake in ad tracking.
 *
 * Customer details are hashed before they leave this server. Meta matches on
 * the hash; the actual phone number and name never travel.
 */

const API_VERSION = "v21.0";

/** Meta requires lowercase, trimmed, SHA-256. Unhashed data is rejected. */
function hash(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

/** Pakistani mobile 03XXXXXXXXX becomes 923XXXXXXXXX, the format Meta expects. */
function normalisePhoneForMeta(phone: string): string {
  return `92${phone.replace(/^0/, "")}`;
}

export type PurchaseEvent = {
  eventId: string;
  orderNumber: string;
  value: number;
  customerName: string;
  customerPhone: string;
  city: string;
  contents: { id: string; quantity: number; price: number }[];
  /** Passed through from the browser so Meta can match the two reports. */
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
};

export function metaCapiConfigured(): boolean {
  return Boolean(process.env.META_PIXEL_ID && process.env.META_CAPI_ACCESS_TOKEN);
}

/**
 * Reports a completed order to Meta.
 *
 * Deliberately never throws. Ad tracking failing must not stop an order from
 * being placed — the sale matters more than the report of it.
 */
export async function sendPurchaseToMeta(event: PurchaseEvent): Promise<void> {
  if (!metaCapiConfigured()) return;

  const pixelId = process.env.META_PIXEL_ID;
  const token = process.env.META_CAPI_ACCESS_TOKEN;

  const [firstName, ...rest] = event.customerName.trim().split(/\s+/);

  const payload = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        event_id: event.eventId,
        action_source: "website",
        user_data: {
          ph: [hash(normalisePhoneForMeta(event.customerPhone))],
          fn: [hash(firstName ?? "")],
          ...(rest.length > 0 && { ln: [hash(rest.join(" "))] }),
          ct: [hash(event.city)],
          country: [hash("pk")],
          ...(event.clientIp && { client_ip_address: event.clientIp }),
          ...(event.userAgent && { client_user_agent: event.userAgent }),
          ...(event.fbp && { fbp: event.fbp }),
          ...(event.fbc && { fbc: event.fbc }),
        },
        custom_data: {
          currency: "PKR",
          value: event.value,
          order_id: event.orderNumber,
          content_type: "product",
          contents: event.contents.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            item_price: item.price,
          })),
        },
      },
    ],
    ...(process.env.META_TEST_EVENT_CODE && {
      test_event_code: process.env.META_TEST_EVENT_CODE,
    }),
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/${API_VERSION}/${pixelId}/events?access_token=${token}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      const detail = await response.text();
      console.error("[meta-capi] Purchase not accepted:", response.status, detail.slice(0, 300));
    }
  } catch (error) {
    console.error("[meta-capi] could not reach Meta:", error);
  }
}
