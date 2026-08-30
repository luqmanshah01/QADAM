"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { normalizePhone } from "@/lib/checkout";

import { site } from "@/lib/site";

/**
 * Order tracking.
 *
 * This page exists to stop the phone ringing. Cash-on-Delivery customers ask
 * "where is my parcel?" constantly, and every one of those is a call somebody
 * has to answer.
 *
 * Both fields are required. Order number alone would let anyone walk through
 * QD-1000, QD-1001, QD-1002 and read other people's names and addresses.
 */
export function TrackForm() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ orderNumber?: string; phone?: string }>({});
  const [notFound, setNotFound] = useState(false);
  const [checking, setChecking] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setNotFound(false);

    const found: typeof errors = {};
    if (!orderNumber.trim()) found.orderNumber = "Enter the order number from your confirmation.";
    if (!phone.trim()) found.phone = "Enter the mobile number you ordered with.";
    else if (!normalizePhone(phone))
      found.phone = "That does not look like a Pakistani mobile number.";

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setChecking(true);

    /*
      Ask the server whether this combination exists before navigating, so a
      wrong number shows the message here rather than on an empty order page.
    */
    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber.trim())}?phone=${encodeURIComponent(phone)}`,
      );

      if (!response.ok) {
        setNotFound(true);
        setChecking(false);
        return;
      }

      const payload = await response.json();

      // `placed=0` so the page reads as a status check, not a fresh confirmation.
      router.push(
        `/order/${payload.data.orderNumber}?phone=${encodeURIComponent(phone)}&placed=0`,
      );
    } catch {
      setNotFound(true);
      setChecking(false);
    }
  }

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-50">
            <Search className="size-6 text-brand-600" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold sm:text-3xl">Track your order</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Enter your order number and the mobile number you ordered with.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
          <Input
            id="orderNumber"
            label="Order number"
            placeholder="QD-4821"
            value={orderNumber}
            onChange={(e) => {
              setOrderNumber(e.target.value);
              setErrors((c) => ({ ...c, orderNumber: undefined }));
              setNotFound(false);
            }}
            error={errors.orderNumber}
            hint="On your confirmation screen, starting with QD-"
          />

          <Input
            id="phone"
            label="Mobile number"
            type="tel"
            inputMode="tel"
            placeholder="0300 1234567"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setErrors((c) => ({ ...c, phone: undefined }));
              setNotFound(false);
            }}
            error={errors.phone}
          />

          {notFound && (
            <div role="alert" className="rounded-xl bg-danger-50 p-4 text-sm text-danger-600">
              <p className="font-semibold">No order found</p>
              <p className="mt-1 leading-relaxed">
                The order number and mobile number have to match the ones used at checkout. Still
                stuck?{" "}
                <a
                  href={`https://wa.me/${site.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  Message us
                </a>{" "}
                and we will look it up.
              </p>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={checking} className="w-full">
            {checking ? "Checking…" : "Find my order"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs leading-relaxed text-ink-500">
          Orders are usually delivered within {site.deliveryDays}. The rider calls before arriving.
        </p>
      </div>
    </Container>
  );
}
