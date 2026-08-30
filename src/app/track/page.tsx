import type { Metadata } from "next";

import { TrackForm } from "@/components/order/track-form";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check where your order has reached using your order number and mobile number.",
};

export default function TrackPage() {
  return <TrackForm />;
}
