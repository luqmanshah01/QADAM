"use client";

import { useEffect, useRef } from "react";

import { track, type TrackedProduct } from "@/lib/analytics";

/**
 * Fires one tracking event when a page is shown, then never again.
 *
 * Dropped into a server-rendered page so that page does not have to become a
 * client component just to report a view.
 *
 * The `fired` guard matters: React runs effects twice in development, and
 * without it every product view would be reported twice, quietly doubling the
 * numbers you make ad decisions from.
 */
export function TrackEvent({
  event,
  products,
  value,
  orderNumber,
  eventId,
}: {
  event: "ViewContent" | "InitiateCheckout" | "Purchase";
  products: TrackedProduct[];
  value: number;
  orderNumber?: string;
  eventId?: string;
}) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;

    track(event, { products, value, orderNumber }, eventId);
  }, [event, products, value, orderNumber, eventId]);

  return null;
}
