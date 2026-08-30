import { Check, Clock, Gem, Mail, MapPin, MessageSquare, Phone, Ruler } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { site } from "@/lib/site";
import { formatPKR } from "@/lib/utils";

/**
 * ABOUT PAGE
 *
 * The copy here is deliberately modest. This is a new shop, so it does not
 * claim years of experience or thousands of happy customers — a claim a
 * customer can disprove costs more trust than it buys. What it does instead is
 * be specific about how the shop works, which is what a cautious
 * Cash-on-Delivery buyer is actually trying to find out.
 */

export const metadata: Metadata = {
  title: "About us",
  description: `${site.name} is an independent shop in ${site.addressLine}, selling imported shoes and clothing across Pakistan with Cash on Delivery.`,
};

const QUALITY_POINTS = [
  {
    icon: Gem,
    title: "Chosen, not just listed",
    body: "We pick from imported stock on material and construction — leather that creases instead of cracking, cotton with enough weight to hold its shape. We would rather carry twelve things worth owning than two hundred that are not.",
  },
  {
    icon: Ruler,
    title: "Sizing you can check",
    body: "Every product carries a size guide with real measurements, and shoes are listed with foot length in centimetres. Brand numbering varies; a measured foot does not. Wrong size is the most common reason an order comes back, and it is avoidable.",
  },
  {
    icon: MessageSquare,
    title: "Straight answers",
    body: "Ask us before you order and we will tell you honestly whether something will fit or suit you — including when the answer is no. A refused delivery costs us more than a lost sale.",
  },
];

const CUSTOMER_PROMISES = [
  "Pay cash when the parcel reaches you. Nothing in advance, ever.",
  "Open the parcel and check the item before you pay the rider.",
  "Wrong size or not as described? Exchange within 7 days of delivery.",
  `Delivery is ${formatPKR(site.deliveryCharge)}, and free on orders over ${formatPKR(site.freeDeliveryOver)}.`,
  "A real person answers our WhatsApp — usually within a few hours.",
];

export default function AboutPage() {
  return (
    <Container className="pb-16 pt-10">
      {/* Heading + opening paragraph */}
      <header className="max-w-3xl">
        <h1 className="text-3xl font-extrabold sm:text-4xl lg:text-5xl">
          A small shop, run properly
        </h1>

        <p className="mt-5 text-base leading-relaxed text-ink-700 sm:text-lg">
          {site.name} is an independent shop based in {site.addressLine}. We bring in shoes and
          clothing from abroad and send them anywhere in Pakistan, with payment collected at your
          door. We are new, we are small, and we would rather earn a second order from you than
          squeeze the most out of the first.
        </p>
      </header>

      {/* Image */}
      <div className="relative mt-10 aspect-[16/10] w-full overflow-hidden rounded-card sm:aspect-[16/7]">
        <Image
          src="/about.jpg"
          alt="A rail of clothing in a small shop"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {/*
        Mission — centred.

        The heading previously sat in a narrow left column with the text beside
        it, which left it stranded against a lot of empty space. Centring the
        whole block reads as a deliberate statement instead.
      */}
      <section className="mt-14 text-center sm:mt-16">
        <h2 className="text-2xl font-bold sm:text-3xl">Our mission</h2>

        <div className="mx-auto mt-5 max-w-2xl space-y-4 text-base leading-relaxed text-ink-700">
          <p>
            Buying clothes online in Pakistan still asks a lot of trust. You send money to a page
            you found in an advert, and hope that what arrives resembles the photograph.
          </p>
          <p>
            Our mission is simple: make imported footwear and clothing available at an honest price,
            and never ask anyone to pay before they have the item in their hands. Cash on Delivery
            is not a feature we bolted on — it is the whole basis of how we sell.
          </p>
          <p className="font-medium text-ink-900">
            If we describe something accurately, price it fairly and let you inspect it before you
            pay, we do not need to be clever about anything else.
          </p>
        </div>
      </section>

      {/* Brand quality */}
      <section className="mt-16">
        <h2 className="text-2xl font-bold sm:text-3xl">Brand quality</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-600 sm:text-base">
          Three things we hold ourselves to, and that you can hold us to.
        </p>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {QUALITY_POINTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-card border border-ink-200 bg-ink-50 p-6">
              <span className="flex size-11 items-center justify-center rounded-full bg-white text-brand-600 ring-1 ring-ink-200">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Our customers */}
      <section className="mt-16 rounded-card bg-ink-900 p-7 text-white sm:p-10">
        <h2 className="text-2xl font-bold sm:text-3xl">What you get, every order</h2>
        <p className="mt-2 max-w-2xl text-sm text-white/70 sm:text-base">
          Not marketing lines — these are the terms we actually work to.
        </p>

        <ul className="mt-7 grid gap-4 sm:grid-cols-2">
          {CUSTOMER_PROMISES.map((promise) => (
            <li key={promise} className="flex gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-ink-950">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <span className="text-sm leading-relaxed text-white/85">{promise}</span>
            </li>
          ))}
        </ul>

        <Link
          href="/shop"
          className={buttonStyles({ variant: "brand", size: "lg", className: "mt-8" })}
        >
          Start shopping
        </Link>
      </section>

      {/* Contact */}
      <section className="mt-16">
        <h2 className="text-2xl font-bold sm:text-3xl">Talk to us</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-600 sm:text-base">
          Questions about sizing, an order on its way, or something you want us to source — write to
          us and a person will answer. There is no call centre here.
        </p>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href={`mailto:${site.email}?subject=${encodeURIComponent(`Question for ${site.name}`)}`}
            className="group rounded-card border border-ink-200 p-5 transition-colors hover:border-ink-400"
          >
            <Mail className="size-5 text-brand-600" />
            <p className="mt-3 text-sm font-semibold text-ink-900">Email us</p>
            <p className="mt-1 break-all text-sm text-ink-600 group-hover:text-ink-900">
              {site.email}
            </p>
          </a>

          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-card border border-ink-200 p-5 transition-colors hover:border-ink-400"
          >
            <Phone className="size-5 text-brand-600" />
            <p className="mt-3 text-sm font-semibold text-ink-900">WhatsApp</p>
            <p className="mt-1 text-sm text-ink-600 group-hover:text-ink-900">
              {site.phoneDisplay}
            </p>
          </a>

          <div className="rounded-card border border-ink-200 p-5">
            <MapPin className="size-5 text-brand-600" />
            <p className="mt-3 text-sm font-semibold text-ink-900">Where we are</p>
            <p className="mt-1 text-sm text-ink-600">{site.addressLine}</p>
          </div>

          <div className="rounded-card border border-ink-200 p-5">
            <Clock className="size-5 text-brand-600" />
            <p className="mt-3 text-sm font-semibold text-ink-900">When we reply</p>
            <p className="mt-1 text-sm text-ink-600">
              Monday to Saturday, 10am – 8pm. Usually within a few hours.
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm text-ink-600">
          Prefer to write?{" "}
          <a
            href={`mailto:${site.email}?subject=${encodeURIComponent(`Question for ${site.name}`)}`}
            className="font-semibold text-ink-900 underline underline-offset-2"
          >
            {site.email}
          </a>{" "}
          — we read every message.
        </p>
      </section>
    </Container>
  );
}
