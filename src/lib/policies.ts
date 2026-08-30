import { site } from "@/lib/site";
import { formatPKR } from "@/lib/utils";

/**
 * POLICY PAGE CONTENT
 *
 * These four pages are a launch requirement, not a nicety: Meta checks for a
 * visible returns, shipping and privacy policy before approving an ad account.
 * No policies means no advertising, which for this shop means no orders.
 *
 * IMPORTANT — these are plain-language drafts written to match how the shop
 * actually works. They are not legal advice and have not been reviewed by a
 * lawyer. Read every line and correct anything you cannot honestly stand
 * behind, because a policy you do not follow is worse than none at all.
 */

export type PolicySection = { heading: string; paragraphs: string[]; bullets?: string[] };

export type Policy = {
  slug: string;
  title: string;
  summary: string;
  updated: string;
  sections: PolicySection[];
};

const UPDATED = "23 August 2026";

export const POLICIES: Policy[] = [
  {
    slug: "returns",
    title: "Returns & refunds",
    summary: "What to do if something does not fit or is not what you expected.",
    updated: UPDATED,
    sections: [
      {
        heading: "Check before you pay",
        paragraphs: [
          "Because you pay cash on delivery, you can open the parcel and check the item in front of the rider before handing over any money. If it is clearly the wrong item, damaged, or not what was shown on the website, refuse the parcel and pay nothing.",
          "This is the simplest way to avoid a return altogether, and we would always rather you did this than accept something you are unhappy with.",
        ],
      },
      {
        heading: "Exchanges within 7 days",
        paragraphs: [
          "If you have accepted and paid for an order and then want a different size or colour, contact us within 7 days of delivery and we will arrange an exchange, subject to the replacement being in stock.",
        ],
        bullets: [
          "The item must be unworn and unwashed, with its original packaging and any tags still attached.",
          "Footwear must not have been worn outdoors — soles must be unmarked.",
          "Message us on WhatsApp first so we can confirm the replacement is available before you send anything back.",
        ],
      },
      {
        heading: "Refunds",
        paragraphs: [
          "Where an exchange is not possible — for example the item is out of stock — we will refund what you paid for the item.",
          "Refunds are sent by bank transfer, JazzCash or Easypaisa to an account in the name of the person who placed the order, usually within 5 working days of us receiving the item back.",
          "The original delivery charge is not refunded unless the item was faulty, damaged or the wrong item was sent.",
        ],
      },
      {
        heading: "What cannot be returned",
        paragraphs: [
          "Items showing signs of wear, washing, alteration or damage caused after delivery cannot be exchanged or refunded. Neither can items returned without prior contact, because we cannot match an unexpected parcel to an order.",
        ],
      },
      {
        heading: "Return delivery cost",
        paragraphs: [
          "If the fault is ours — wrong item, damaged item, or an item materially different from its description — we pay the return delivery. If you have simply changed your mind or ordered the wrong size, the return delivery cost is yours.",
        ],
      },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping & delivery",
    summary: "Where we deliver, how long it takes and what it costs.",
    updated: UPDATED,
    sections: [
      {
        heading: "Where we deliver",
        paragraphs: [
          `We currently deliver across Pakistan to the cities listed at checkout: ${site.cities.join(", ")}.`,
          "If your city is not on the list, message us before ordering. We can often arrange delivery, but we would rather agree it with you first than take an order we cannot fulfil.",
        ],
      },
      {
        heading: "Delivery time",
        paragraphs: [
          `Orders are normally delivered within ${site.deliveryDays} of being confirmed. Remote areas and public holidays can add a day or two.`,
          "We call to confirm every order before it is dispatched. If we cannot reach you after repeated attempts, the order will not be sent — so please use a number you actually answer.",
        ],
      },
      {
        heading: "Delivery charges",
        paragraphs: [
          `Delivery is ${formatPKR(site.deliveryCharge)} per order, and free on orders over ${formatPKR(site.freeDeliveryOver)}. The charge is shown in your cart before you place the order — there are no charges added later.`,
        ],
      },
      {
        heading: "Payment on delivery",
        paragraphs: [
          "All orders are Cash on Delivery. You pay the rider in cash when the parcel arrives. Nothing is charged online and we never ask for advance payment or bank details.",
          "Please have the exact amount ready where possible, as riders do not always carry change.",
        ],
      },
      {
        heading: "Refused and undelivered parcels",
        paragraphs: [
          "You may refuse a parcel at the door after inspecting it, and you will owe nothing. However, repeatedly placing orders and refusing them on arrival costs us the delivery both ways, and we reserve the right to decline future orders from that number.",
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    summary: "What we collect, why we need it, and what we never do with it.",
    updated: UPDATED,
    sections: [
      {
        heading: "What we collect",
        paragraphs: [
          "When you place an order we collect your name, mobile number, delivery address, city and any note you add. That is all. We do not collect payment card details, because you pay in cash on delivery.",
        ],
      },
      {
        heading: "Why we need it",
        paragraphs: [
          "Your name and address are needed to deliver the parcel. Your mobile number is needed so we can confirm the order and so the rider can call you on the day.",
          "We share these details with the courier company handling your delivery, and with nobody else.",
        ],
      },
      {
        heading: "What we never do",
        paragraphs: [
          "We do not sell, rent or trade your details to anyone. We do not send marketing messages to people who have not asked for them.",
        ],
      },
      {
        heading: "Cookies and website data",
        paragraphs: [
          "Your shopping cart is stored in your own browser so it is still there when you come back. It is not sent to us until you place an order, and clearing your browser data removes it.",
          "We may use analytics and advertising tools, such as Meta Pixel, to understand how people find and use the site. These may set cookies. You can block cookies in your browser settings; the shop will still work.",
        ],
      },
      {
        heading: "Keeping and deleting your details",
        paragraphs: [
          "We keep order records for as long as we need them for accounts and to handle returns.",
          `You can ask us what we hold about you, or ask us to delete it, by writing to ${site.email}. We will respond within a reasonable time.`,
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms of service",
    summary: "The basis on which we sell to you.",
    updated: UPDATED,
    sections: [
      {
        heading: "About us",
        paragraphs: [
          `${site.name} is an independent retailer based at ${site.addressLine}, selling imported footwear and clothing within Pakistan. You can reach us at ${site.email} or on ${site.phoneDisplay}.`,
        ],
      },
      {
        heading: "Placing an order",
        paragraphs: [
          "Placing an order on this website is an offer to buy. A contract exists only once we have confirmed your order, normally by phone. We may decline an order — for example if the item is no longer in stock, the address is outside our delivery area, or we have reason to believe the order is not genuine.",
        ],
      },
      {
        heading: "Prices and product information",
        paragraphs: [
          "All prices are in Pakistani Rupees and include applicable taxes. Delivery is charged separately and shown before you order.",
          "We describe every product as accurately as we can, including measurements. Colours can look different between screens, and a small variation between the photograph and the item is normal. Where a difference is material, our returns policy applies.",
        ],
      },
      {
        heading: "Stock",
        paragraphs: [
          "Stock levels shown on the site are kept as accurate as we can manage, but an item can sell out between you ordering and us confirming. If that happens we will tell you and either arrange an alternative or cancel the order at no cost to you.",
        ],
      },
      {
        heading: "Your responsibilities",
        paragraphs: [
          "Please give a complete, accurate address and a mobile number you answer. Orders that cannot be confirmed by phone are not dispatched.",
        ],
      },
      {
        heading: "Changes to these terms",
        paragraphs: [
          "We may update these terms from time to time. The version published on this page at the moment you place an order is the version that applies to it.",
        ],
      },
    ],
  },
];

export function getPolicy(slug: string) {
  return POLICIES.find((p) => p.slug === slug);
}
