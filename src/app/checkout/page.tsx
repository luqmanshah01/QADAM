import type { Metadata } from "next";

import { CheckoutView } from "@/components/checkout/checkout-view";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Enter your delivery details and pay cash when your order arrives.",
};

/**
 * /checkout
 *
 * Server page for the title only. The form itself runs in the browser because
 * it reads the cart, which lives in browser storage.
 */
export default function CheckoutPage() {
  return <CheckoutView />;
}
