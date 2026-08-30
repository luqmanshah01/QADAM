import type { Metadata } from "next";

import { OrderView } from "@/components/order/order-view";

export const metadata: Metadata = {
  title: "Your order",
  description: "Your order details and delivery status.",
  // Order pages must never end up in Google results.
  robots: { index: false, follow: false },
};

/**
 * /order/QD-4821
 *
 * Shown straight after checkout, and reachable again later from the tracking
 * page. Having one page for both means a customer sees the same familiar
 * screen when they come back to check on their parcel.
 */
export default async function OrderPage(props: PageProps<"/order/[orderNumber]">) {
  const { orderNumber } = await props.params;
  const searchParams = await props.searchParams;

  const phone = typeof searchParams.phone === "string" ? searchParams.phone : undefined;
  const justPlaced = searchParams.placed !== "0";

  return <OrderView orderNumber={orderNumber} phone={phone} justPlaced={justPlaced} />;
}
