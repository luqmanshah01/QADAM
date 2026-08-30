import { site } from "@/lib/site";

/**
 * CHECKOUT VALIDATION
 *
 * Kept in its own file, away from the component, because when the backend
 * arrives the server must run these exact same checks. Anything the browser
 * sends can be faked, so browser-side validation is a courtesy to honest
 * customers — never a security measure.
 */

export type CheckoutFields = {
  name: string;
  phone: string;
  address: string;
  city: string;
  landmark: string;
  notes: string;
};

export type CheckoutErrors = Partial<Record<keyof CheckoutFields, string>>;

export const EMPTY_CHECKOUT: CheckoutFields = {
  name: "",
  phone: "",
  address: "",
  city: "",
  landmark: "",
  notes: "",
};

/**
 * Turns any way a Pakistani mobile number gets written into one canonical form.
 *
 * People type 0300-1022434, +92 300 1022434, 92 300 1022434 and 3001022434,
 * all meaning the same number. The courier needs one consistent format, and
 * storing them inconsistently makes it impossible to spot a repeat customer —
 * or a repeat fake order.
 *
 * Returns null when the number cannot be a Pakistani mobile.
 */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, "");

  // Pakistani mobiles are always 3XXXXXXXXX once the prefix is stripped.
  const match = digits.match(/^(?:\+92|0092|92|0)?(3\d{9})$/);
  if (!match) return null;

  return `0${match[1]}`;
}

/** Formats a normalised number for display: 03001022434 -> 0300 102 2434 */
export function formatPhone(normalised: string): string {
  return normalised.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
}

export function validateCheckout(fields: CheckoutFields): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (fields.name.trim().length < 3) {
    errors.name = "Please enter your full name.";
  }

  if (!fields.phone.trim()) {
    errors.phone = "We need a mobile number so the rider can call you.";
  } else if (!normalizePhone(fields.phone)) {
    errors.phone = "That does not look like a Pakistani mobile number. Example: 0300 1234567";
  }

  if (fields.address.trim().length < 10) {
    errors.address = "Please give the full address — house or shop number, street and area.";
  }

  if (!fields.city) {
    errors.city = "Please choose your city.";
  } else if (!site.cities.includes(fields.city as (typeof site.cities)[number])) {
    errors.city = "We do not deliver to that city yet. Message us and we will try to arrange it.";
  }

  return errors;
}
