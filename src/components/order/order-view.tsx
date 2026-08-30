"use client";

import { Check, PackageX, Phone, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { TrackEvent } from "@/components/analytics/track-event";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPhone } from "@/lib/checkout";
import { site } from "@/lib/site";
import { cn, formatPKR } from "@/lib/utils";

/** The four stages an order moves through, in order. */
const STATUS_STEPS = [
  {
    id: "pending",
    label: "Order received",
    description: "We have your order and will confirm it shortly.",
  },
  {
    id: "confirmed",
    label: "Confirmed",
    description: "We have called to confirm and are packing it.",
  },
  { id: "shipped", label: "On its way", description: "Handed to the courier and heading to you." },
  { id: "delivered", label: "Delivered", description: "Delivered and paid for. Thank you." },
];

type OrderItem = {
  id: string;
  slug?: string;
  titleAtPurchase: string;
  sizeAtPurchase: string;
  colourAtPurchase: string;
  imageAtPurchase: string;
  priceAtPurchase: number;
  quantity: number;
};

type Order = {
  orderNumber: string;
  placedAt: string;
  status: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  landmark: string | null;
  notes: string | null;
  subtotal: number;
  deliveryCharge: number;
  total: number;
  items: OrderItem[];
};

/**
 * Shows one order — used both as the confirmation straight after checkout and
 * as the result of looking an order up on the tracking page.
 *
 * `justPlaced` only changes the wording at the top. Everything below is the
 * same, so a customer sees a familiar screen when they come back to check.
 */
export function OrderView({
  orderNumber,
  phone,
  justPlaced = false,
}: {
  orderNumber: string;
  phone?: string;
  justPlaced?: boolean;
}) {
  const [order, setOrder] = useState<Order | null | undefined>(undefined);

  /*
    Ask the server for the order.
    The phone comes either from the URL (when tracking) or from sessionStorage
    (straight after checkout, so no phone number ends up in the address bar).
    The server refuses without it — otherwise anyone could count through order
    numbers and read other customers' addresses.
  */
  useEffect(() => {
    const knownPhone =
      phone ?? window.sessionStorage.getItem(`qadam.order.${orderNumber}`) ?? "";

    if (!knownPhone) {
      setOrder(null);
      return;
    }

    let cancelled = false;

    fetch(`/api/orders/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(knownPhone)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled) setOrder(payload?.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setOrder(null);
      });

    return () => {
      cancelled = true;
    };
  }, [orderNumber, phone]);

  if (order === undefined) {
    return (
      <Container className="py-12">
        <Skeleton className="mx-auto h-8 w-64" />
        <Skeleton className="mx-auto mt-6 h-64 w-full max-w-2xl rounded-card" />
      </Container>
    );
  }

  if (order === null) {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-ink-100">
            <PackageX className="size-7 text-ink-500" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">We could not find that order</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Check the order number and the mobile number you ordered with — they have to match. If
            you are still stuck, message us and we will look it up for you.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/track" className={buttonStyles({ variant: "primary", size: "lg" })}>
              Try again
            </Link>
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              Ask on WhatsApp
            </a>
          </div>
        </div>
      </Container>
    );
  }

  const currentStep = STATUS_STEPS.findIndex((s) => s.id === order.status);
  const placedOn = new Date(order.placedAt).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <Container className="py-8 sm:py-12">
      {/*
        Report the sale — but only on the confirmation straight after ordering,
        never when somebody comes back to check on their parcel. Otherwise one
        order is reported every time they look at it.

        The event id is the order number, matching what the server already sent,
        so Meta counts the two reports as one sale.
      */}
      {justPlaced && (
        <TrackEvent
          event="Purchase"
          eventId={order.orderNumber}
          orderNumber={order.orderNumber}
          value={order.total}
          products={order.items.map((item) => ({
            id: item.id,
            title: item.titleAtPurchase,
            price: item.priceAtPurchase,
            quantity: item.quantity,
          }))}
        />
      )}

      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          {justPlaced && (
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-50">
              <Check className="size-7 text-success-600" strokeWidth={3} />
            </div>
          )}

          <h1 className="mt-5 text-2xl font-extrabold sm:text-3xl">
            {justPlaced ? "Thank you, your order is in" : `Order ${order.orderNumber}`}
          </h1>

          <p className="mt-2 text-sm text-ink-600">
            {justPlaced ? (
              <>
                Order <span className="font-semibold text-ink-900">{order.orderNumber}</span> ·
                placed {placedOn}
              </>
            ) : (
              <>Placed {placedOn}</>
            )}
          </p>

          {justPlaced && (
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-600">
              We will call {formatPhone(order.customerPhone)} to confirm before we send it. Keep{" "}
              <span className="font-semibold text-ink-900">{formatPKR(order.total)}</span> in cash
              ready for the rider — you can check the parcel before you pay.
            </p>
          )}
        </div>

        {/* Status timeline */}
        <ol className="mt-9 space-y-0">
          {STATUS_STEPS.map((step, i) => {
            const done = i <= currentStep;
            const isLast = i === STATUS_STEPS.length - 1;

            return (
              <li key={step.id} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                      done
                        ? "border-success-600 bg-success-600 text-white"
                        : "border-ink-200 bg-white text-ink-300",
                    )}
                  >
                    {done ? (
                      <Check className="size-4" strokeWidth={3} />
                    ) : (
                      <span className="size-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  {!isLast && (
                    <span
                      className={cn("w-0.5 flex-1", done ? "bg-success-600/40" : "bg-ink-200")}
                    />
                  )}
                </div>

                <div className={cn("pb-7", isLast && "pb-0")}>
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      done ? "text-ink-900" : "text-ink-400",
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-600">{step.description}</p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Items */}
        <div className="mt-4 rounded-card border border-ink-200 p-5 sm:p-6">
          <h2 className="text-base font-bold">What is coming</h2>

          <ul className="mt-4 space-y-4">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-ink-50">
                  {item.imageAtPurchase && (
                    <Image
                      src={item.imageAtPurchase}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {/*
                    The title, size, colour, photo and price are the ones from
                    the day of purchase, copied onto the order. If the product
                    is renamed or repriced later, this receipt does not change.
                  */}
                  <p className="text-sm font-semibold text-ink-900">{item.titleAtPurchase}</p>
                  <p className="text-xs text-ink-500">
                    Size {item.sizeAtPurchase} · {item.colourAtPurchase} · Qty {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold text-ink-900">
                  {formatPKR(item.priceAtPurchase * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2.5 border-t border-ink-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-600">Subtotal</dt>
              <dd className="font-medium text-ink-900">{formatPKR(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-600">Delivery</dt>
              <dd className="font-medium text-ink-900">
                {order.deliveryCharge === 0 ? (
                  <span className="text-success-600">Free</span>
                ) : (
                  formatPKR(order.deliveryCharge)
                )}
              </dd>
            </div>
            <div className="flex justify-between border-t border-ink-200 pt-2.5">
              <dt className="text-base font-bold text-ink-900">To pay on delivery</dt>
              <dd className="text-base font-extrabold text-ink-900">{formatPKR(order.total)}</dd>
            </div>
          </dl>
        </div>

        {/* Delivery details */}
        <div className="mt-4 rounded-card border border-ink-200 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Truck className="size-4 text-brand-600" />
            Delivering to
          </h2>

          <div className="mt-3 space-y-1 text-sm text-ink-700">
            <p className="font-medium text-ink-900">{order.customerName}</p>
            <p>{order.address}</p>
            {order.landmark && <p className="text-ink-500">Near {order.landmark}</p>}
            <p>{order.city}</p>
            <p className="pt-1">{formatPhone(order.customerPhone)}</p>
            {order.notes && (
              <p className="pt-2 text-ink-500">
                <span className="font-medium text-ink-700">Note:</span> {order.notes}
              </p>
            )}
          </div>

          <p className="mt-4 border-t border-ink-200 pt-4 text-sm text-ink-600">
            Expected within {site.deliveryDays}.
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hi ${site.name}, I have a question about order ${order.orderNumber}.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles({ variant: "primary", size: "lg" })}
          >
            <Phone className="size-4" />
            Ask about this order
          </a>
          <Link href="/shop" className={buttonStyles({ variant: "outline", size: "lg" })}>
            Continue shopping
          </Link>
        </div>
      </div>
    </Container>
  );
}
