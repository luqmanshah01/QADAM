import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Joins CSS class names together and resolves conflicts.
 *
 * Without it, `"p-2 p-4"` leaves both classes in the HTML and the winner is
 * whichever Tailwind happened to write last. With it, the later one wins,
 * which is what you expect. It also drops `false`/`undefined` values, so
 * conditional classes stay readable:
 *
 *   cn("rounded-full", isActive && "bg-brand-500")
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a number as Pakistani rupees: 4500 becomes "Rs 4,500".
 *
 * We never show paisa — Pakistani retail prices are whole rupees.
 */
export function formatPKR(amount: number) {
  return `Rs ${new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

/**
 * Works out the discount percentage to show on a sale badge.
 * Returns 0 when the product is not on sale, so the badge can be hidden.
 */
export function discountPercent(price: number, compareAtPrice?: number) {
  if (!compareAtPrice || compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}
