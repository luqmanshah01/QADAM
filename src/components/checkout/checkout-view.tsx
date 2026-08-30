"use client";

import { Banknote, Check, ChevronDown, Lock, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useCart } from "@/components/cart/cart-provider";
import { TrackEvent } from "@/components/analytics/track-event";
import { PhoneVerification } from "@/components/checkout/phone-verification";
import { Button, buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  EMPTY_CHECKOUT,
  normalizePhone,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutFields,
} from "@/lib/checkout";
import { site } from "@/lib/site";
import { formatPKR } from "@/lib/utils";

/**
 * CHECKOUT
 *
 * Guest checkout, deliberately. There is no "create an account" step and there
 * never will be one before the order — a shopper arriving from a Facebook
 * advert will abandon rather than sign up, and on Cash on Delivery there is no
 * payment detail to store anyway.
 *
 * Every field on this page is one the courier genuinely needs. Each extra
 * field costs orders.
 */
export function CheckoutView() {
  const { lines, count, subtotal, delivery, total, hydrated, clear } = useCart();
  const router = useRouter();

  const [fields, setFields] = useState<CheckoutFields>(EMPTY_CHECKOUT);
  const [prefilled, setPrefilled] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [placing, setPlacing] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  /*
    If they happen to be signed in, fill the form from their saved details.

    A 401 here is completely normal — most customers are guests, and the shop
    is built so that is the expected case rather than an error.
  */
  useEffect(() => {
    let cancelled = false;

    fetch("/api/account/profile")
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (cancelled || !payload?.data) return;

        const saved = payload.data;
        setFields((current) => ({
          ...current,
          name: saved.name ?? "",
          phone: saved.phone ?? "",
          address: saved.address ?? "",
          city: saved.city ?? "",
        }));
        setPrefilled(true);
      })
      .catch(() => {
        // Not signed in, or offline. Guest checkout carries on unaffected.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function update(key: keyof CheckoutFields, value: string) {
    // Editing the number invalidates any verification of the previous one.
    if (key === "phone") setPhoneVerified(false);
    setFields((current) => ({ ...current, [key]: value }));
    // Clear a field's error the moment the customer starts fixing it.
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const found = validateCheckout(fields);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      // Move focus to the first problem so a phone user is not left hunting.
      const firstKey = Object.keys(found)[0];
      document.getElementById(firstKey)?.focus();
      return;
    }

    setPlacing(true);
    setServerError(null);

    try {
      /*
        Only the items and the delivery details are sent. No prices and no
        total — the server works those out from its own database. Sending a
        total from here would let anyone edit it and buy the shop for a rupee.
      */
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: fields.name,
          phone: fields.phone,
          address: fields.address,
          city: fields.city,
          landmark: fields.landmark,
          notes: fields.notes,
          items: lines.map((line) => ({
            variantId: line.variantId,
            quantity: line.quantity,
          })),
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        // Field-level problems go back on the fields; anything else at the top.
        if (payload.fields) setErrors(payload.fields);
        setServerError(payload.error ?? "We could not place that order.");
        setPlacing(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const orderNumber: string = payload.data.orderNumber;
      const phone = normalizePhone(fields.phone) as string;

      /*
        Remember the phone for this one page load so the confirmation can look
        the order up without putting a phone number in the address bar.
      */
      window.sessionStorage.setItem(`qadam.order.${orderNumber}`, phone);

      // The basket has become an order, so it should no longer be a basket.
      clear();
      router.push(`/order/${orderNumber}`);
    } catch {
      setServerError("We could not reach the server. Check your connection and try again.");
      setPlacing(false);
    }
  }

  if (!hydrated) {
    return (
      <Container className="py-10">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="mt-8 h-96 w-full rounded-card" />
      </Container>
    );
  }

  // While navigating to the confirmation page the cart is already empty, so
  // the empty-cart message below must not flash up in between.
  if (lines.length === 0 && !placing) {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-ink-100">
            <ShoppingBag className="size-7 text-ink-500" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">Nothing to check out</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Your cart is empty. Add something first and then come back here.
          </p>
          <Link
            href="/shop"
            className={buttonStyles({ variant: "primary", size: "lg", className: "mt-6" })}
          >
            Browse products
          </Link>
        </div>
      </Container>
    );
  }

  const orderSummary = (
    <div className="rounded-card border border-ink-200 p-5 sm:p-6">
      <h2 className="text-base font-bold">Order summary</h2>

      <ul className="mt-4 space-y-4">
        {lines.map((line) => (
          <li key={line.key} className="flex gap-3">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-ink-50">
              <Image src={line.image} alt="" fill sizes="56px" className="object-cover" />
              <span className="absolute right-0 top-0 flex size-5 items-center justify-center rounded-bl-lg bg-ink-900 text-[10px] font-bold text-white">
                {line.quantity}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-900">{line.title}</p>
              <p className="text-xs text-ink-500">
                Size {line.size} · {line.colour}
              </p>
            </div>

            <p className="text-sm font-semibold text-ink-900">{formatPKR(line.lineTotal)}</p>
          </li>
        ))}
      </ul>

      <dl className="mt-5 space-y-2.5 border-t border-ink-200 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-600">Subtotal</dt>
          <dd className="font-medium text-ink-900">{formatPKR(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-600">Delivery</dt>
          <dd className="font-medium text-ink-900">
            {delivery === 0 ? <span className="text-success-600">Free</span> : formatPKR(delivery)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-baseline justify-between border-t border-ink-200 pt-4">
        <span className="text-base font-bold">To pay on delivery</span>
        <span className="text-xl font-extrabold">{formatPKR(total)}</span>
      </div>
    </div>
  );

  return (
    <Container className="py-8 sm:py-10">
      <TrackEvent
        event="InitiateCheckout"
        products={lines.map((line) => ({
          id: line.productId,
          title: line.title,
          price: line.price,
          quantity: line.quantity,
        }))}
        value={total}
      />

      <h1 className="text-2xl font-extrabold sm:text-3xl">Checkout</h1>
      <p className="mt-2 text-sm text-ink-600">
        No account needed. Fill in where the parcel should go and pay the rider when it arrives.
      </p>

      {/* Problems the server reported: sold out, too many orders today, etc. */}
      {serverError && (
        <div
          role="alert"
          className="mt-5 rounded-card border border-danger-600 bg-danger-50 p-4 text-sm font-medium text-danger-600"
        >
          {serverError}
        </div>
      )}

      {/* Collapsible summary on phones, so the form is reachable straight away. */}
      <div className="mt-6 lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((open) => !open)}
          aria-expanded={summaryOpen}
          className="flex w-full items-center justify-between rounded-card border border-ink-200 bg-ink-50 px-4 py-3.5"
        >
          <span className="flex items-center gap-2 text-sm font-medium text-ink-800">
            <ShoppingBag className="size-4" />
            {summaryOpen ? "Hide" : "Show"} order summary ({count})
          </span>
          <span className="flex items-center gap-2">
            <span className="text-base font-bold text-ink-900">{formatPKR(total)}</span>
            <ChevronDown
              className={`size-4 text-ink-500 transition-transform ${summaryOpen ? "rotate-180" : ""}`}
            />
          </span>
        </button>

        {summaryOpen && <div className="mt-3">{orderSummary}</div>}
      </div>

      <div className="mt-8 gap-10 lg:grid lg:grid-cols-[1fr_380px]">
        <form onSubmit={handleSubmit} noValidate className="lg:self-start">
          <section>
            <h2 className="text-lg font-bold">Delivery details</h2>

            {prefilled && (
              <p className="mt-2 rounded-xl bg-success-50 p-3 text-sm text-success-600">
                Filled in from your saved details. Change anything that has moved.
              </p>
            )}

            <div className="mt-4 space-y-4">
              <Input
                id="name"
                label="Full name"
                placeholder="Ahmed Raza"
                autoComplete="name"
                value={fields.name}
                onChange={(e) => update("name", e.target.value)}
                error={errors.name}
              />

              <Input
                id="phone"
                label="Mobile number"
                type="tel"
                inputMode="tel"
                placeholder="0300 1234567"
                autoComplete="tel"
                value={fields.phone}
                onChange={(e) => update("phone", e.target.value)}
                error={errors.phone}
                hint="The rider will call this number before delivery."
              />

              <PhoneVerification
                phone={fields.phone}
                verified={phoneVerified}
                onVerified={() => setPhoneVerified(true)}
              />

              <Textarea
                id="address"
                label="Complete address"
                rows={3}
                placeholder="House 12, Street 4, Satellite Town"
                autoComplete="street-address"
                value={fields.address}
                onChange={(e) => update("address", e.target.value)}
                error={errors.address}
                hint="House or shop number, street and area."
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  id="city"
                  label="City"
                  value={fields.city}
                  onChange={(e) => update("city", e.target.value)}
                  error={errors.city}
                >
                  <option value="">Choose your city</option>
                  {site.cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </Select>

                <Input
                  id="landmark"
                  label="Nearby landmark (optional)"
                  placeholder="Opposite Allied Bank"
                  value={fields.landmark}
                  onChange={(e) => update("landmark", e.target.value)}
                />
              </div>

              <Textarea
                id="notes"
                label="Order notes (optional)"
                rows={2}
                placeholder="Call before delivery, deliver after 5pm…"
                value={fields.notes}
                onChange={(e) => update("notes", e.target.value)}
              />
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-bold">Payment</h2>

            {/*
              One payment method, already selected. Online gateways come later;
              presenting a choice of one is just a step to click through.
            */}
            <div className="mt-4 flex items-start gap-3 rounded-card border-2 border-ink-900 bg-ink-50 p-4">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ink-900">
                <Check className="size-3 text-white" strokeWidth={3} />
              </span>
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <Banknote className="size-4 text-brand-600" />
                  Cash on Delivery
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-600">
                  Pay {formatPKR(total)} in cash when the parcel reaches you. Check the item before
                  you hand over the money.
                </p>
              </div>
            </div>
          </section>

          <div className="mt-8">
            <Button
              type="submit"
              variant="brand"
              size="lg"
              disabled={placing}
              className="w-full lg:w-auto lg:min-w-72"
            >
              {placing ? "Placing order…" : `Place order · ${formatPKR(total)}`}
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-500 lg:justify-start">
              <Lock className="size-3.5" />
              No advance payment. Nothing is charged online.
            </p>
          </div>
        </form>

        <aside className="mt-10 hidden lg:mt-0 lg:block lg:self-start">{orderSummary}</aside>
      </div>
    </Container>
  );
}
