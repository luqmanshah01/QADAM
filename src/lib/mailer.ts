import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

import { site } from "@/lib/site";

/**
 * SENDING EMAIL
 *
 * There is no email provider connected yet, so nothing actually leaves the
 * computer. Instead every message is printed to the terminal and appended to
 * `.mail/outbox.log`, where you can open it and click the link.
 *
 * That is deliberate. It means the whole forgotten-password flow can be built
 * and tested today, and connecting a real provider later is a change to one
 * function rather than to the six places that send mail.
 *
 * To go live, sign up with Resend or Brevo (both have free tiers that work
 * from Pakistan), put the key in .env, and fill in `sendViaProvider` below.
 */

export type Mail = {
  to: string;
  subject: string;
  /** Plain text. Always required — some people block HTML mail entirely. */
  text: string;
  html?: string;
};

const OUTBOX = path.join(process.cwd(), ".mail", "outbox.log");

async function sendToOutbox(mail: Mail) {
  const stamp = new Date().toISOString();
  const record =
    `\n${"=".repeat(70)}\n` +
    `${stamp}\nTo: ${mail.to}\nSubject: ${mail.subject}\n${"-".repeat(70)}\n` +
    `${mail.text}\n`;

  console.log(`\n[mail] would send to ${mail.to}: ${mail.subject}`);
  console.log(mail.text);

  await mkdir(path.dirname(OUTBOX), { recursive: true });
  await appendFile(OUTBOX, record, "utf8");
}

/**
 * Where a real provider goes.
 *
 * Resend, as an example, is one fetch call:
 *
 *   await fetch("https://api.resend.com/emails", {
 *     method: "POST",
 *     headers: {
 *       authorization: `Bearer ${process.env.RESEND_API_KEY}`,
 *       "content-type": "application/json",
 *     },
 *     body: JSON.stringify({
 *       from: `${site.name} <noreply@yourdomain.pk>`,
 *       to: mail.to,
 *       subject: mail.subject,
 *       text: mail.text,
 *       html: mail.html,
 *     }),
 *   })
 */
async function sendViaProvider(_mail: Mail): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) return false;
  // Not wired up yet — see the comment above.
  return false;
}

export async function sendMail(mail: Mail): Promise<void> {
  const sent = await sendViaProvider(mail);
  if (!sent) await sendToOutbox(mail);
}

/** The forgotten-password email. */
export function passwordResetMail(to: string, resetUrl: string): Mail {
  const text = [
    `Someone asked to reset the password for your ${site.name} account.`,
    "",
    "Open this link to choose a new one:",
    resetUrl,
    "",
    "The link works once and expires in one hour.",
    "",
    "If this was not you, ignore this email — your password has not changed,",
    `and nobody can get in without this link. Questions: ${site.email}`,
  ].join("\n");

  return { to, subject: `Reset your ${site.name} password`, text };
}
