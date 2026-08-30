/**
 * AD TRACKING — the browser half
 *
 * Facebook and TikTok only learn which adverts produce sales if the shop tells
 * them. Without this, money spent on ads buys traffic but no usable data, and
 * the platforms cannot find more people like your buyers.
 *
 * Nothing here runs unless a pixel ID is configured, so the site works exactly
 * the same before you have one.
 *
 * The events that matter, in the order a customer meets them:
 *   PageView       -> every page
 *   ViewContent    -> looked at a product
 *   AddToCart      -> put it in the basket
 *   InitiateCheckout -> started checkout
 *   Purchase       -> ordered. This is the one that trains the algorithm.
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (event: string, data?: unknown) => void; page: () => void };
  }
}

export const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
export const tiktokPixelId = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ?? "";
export const analyticsEnabled = Boolean(metaPixelId || tiktokPixelId);

export type TrackedProduct = {
  id: string;
  title: string;
  price: number;
  quantity?: number;
};

/**
 * Sends one event to whichever pixels are configured.
 *
 * `eventId` matters for Purchase: the same id is sent from the browser AND
 * from our server. Meta uses it to recognise the two reports as one sale
 * rather than counting the order twice — which would make every advert look
 * twice as effective as it is.
 */
export function track(
  event: "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase",
  data: { products: TrackedProduct[]; value: number; orderNumber?: string },
  eventId?: string,
) {
  if (typeof window === "undefined") return;

  const contents = data.products.map((product) => ({
    id: product.id,
    quantity: product.quantity ?? 1,
    item_price: product.price,
  }));

  if (window.fbq) {
    window.fbq(
      "track",
      event,
      {
        content_type: "product",
        content_ids: data.products.map((p) => p.id),
        contents,
        value: data.value,
        currency: "PKR",
        ...(data.orderNumber && { order_id: data.orderNumber }),
      },
      eventId ? { eventID: eventId } : undefined,
    );
  }

  if (window.ttq) {
    // TikTok uses its own event names for two of these.
    const tiktokEvent =
      event === "Purchase"
        ? "CompletePayment"
        : event === "InitiateCheckout"
          ? "InitiateCheckout"
          : event;

    window.ttq.track(tiktokEvent, {
      contents: data.products.map((p) => ({
        content_id: p.id,
        content_name: p.title,
        quantity: p.quantity ?? 1,
        price: p.price,
      })),
      value: data.value,
      currency: "PKR",
    });
  }
}
