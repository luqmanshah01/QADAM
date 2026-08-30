/**
 * Every piece of store-wide information lives here, in one file.
 *
 * If the shop name, WhatsApp number, delivery charge or email ever changes,
 * you change it HERE and it updates everywhere on the site automatically.
 * Nothing else needs editing.
 */

export const site = {
  /** PLACEHOLDER NAME — "Qadam" is Urdu for "step/footstep". Change it to your real brand. */
  name: "Qadam",
  tagline: "Imported shoes & clothing, delivered across Pakistan",
  description:
    "Imported footwear and apparel, shipped anywhere in Pakistan with Cash on Delivery. Honest pricing, easy returns.",

  /** Contact details. */
  email: "luqmanpk434@gmail.com",
  /** WhatsApp number in international format, no + and no spaces. 0300... becomes 92300... */
  whatsapp: "923001022434",
  phoneDisplay: "+92 300 102 2434",
  /** Local format, shown where a Pakistani customer expects to see it. */
  phoneLocal: "0300 102 2434",
  addressLine: "Commercial Market, Rawalpindi, Pakistan",

  /** Money and delivery rules. Used by the cart and checkout later. */
  currency: "PKR",
  deliveryCharge: 250,
  freeDeliveryOver: 3000,
  deliveryDays: "3–5 working days",

  /** Cities we currently deliver to. The checkout dropdown reads this list. */
  cities: [
    "Karachi",
    "Lahore",
    "Islamabad",
    "Rawalpindi",
    "Faisalabad",
    "Multan",
    "Peshawar",
    "Quetta",
    "Sialkot",
    "Gujranwala",
    "Hyderabad",
    "Bahawalpur",
  ],

  /** Main navigation links, shown in the navbar and the mobile menu. */
  nav: [
    { label: "Home", href: "/" },
    { label: "Shoes", href: "/shop/shoes" },
    { label: "Clothes", href: "/shop/clothes" },
    { label: "About", href: "/about" },
  ],

  /** Footer link groups. */
  footerShop: [
    { label: "All products", href: "/shop" },
    { label: "Shoes", href: "/shop/shoes" },
    { label: "Clothes", href: "/shop/clothes" },
    { label: "Track my order", href: "/track" },
  ],
  footerHelp: [
    { label: "Returns & refunds", href: "/policies/returns" },
    { label: "Shipping", href: "/policies/shipping" },
    { label: "Privacy policy", href: "/policies/privacy" },
    { label: "Terms of service", href: "/policies/terms" },
  ],

  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    tiktok: "https://tiktok.com/",
  },
} as const;

export type Site = typeof site;
