import type { Metadata } from "next";

import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the items in your cart before checking out with Cash on Delivery.",
};

/**
 * /cart
 *
 * A thin server page whose only job is the page title. The cart itself has to
 * run in the browser, because that is where the basket is stored.
 */
export default function CartPage() {
  return <CartView />;
}
