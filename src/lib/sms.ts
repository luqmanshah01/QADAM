import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

import { site } from "@/lib/site";

/**
 * SENDING SMS
 *
 * No SMS provider is connected yet, so messages are printed to the terminal
 * and appended to `.mail/sms.log` instead of being sent. That lets the whole
 * verification flow be built and tested now; connecting a provider later is a
 * change to one function.
 *
 * For Pakistan the usual choices are Twilio (works everywhere, priced in
 * dollars) or a local aggregator such as Telenor's Bulk SMS or Jazz's
 * corporate SMS, which are considerably cheaper per message and support Urdu.
 * Local providers usually require a registered business and a masked sender
 * ID, which takes a few days to arrange — worth starting early.
 */

const OUTBOX = path.join(process.cwd(), ".mail", "sms.log");

async function sendToOutbox(to: string, message: string) {
  const record = `\n${"=".repeat(60)}\n${new Date().toISOString()}\nTo: ${to}\n${"-".repeat(60)}\n${message}\n`;

  console.log(`\n[sms] would send to ${to}: ${message}`);

  await mkdir(path.dirname(OUTBOX), { recursive: true });
  await appendFile(OUTBOX, record, "utf8");
}

/**
 * Where a real provider goes.
 *
 * Twilio, as an example:
 *
 *   const auth = Buffer.from(`${sid}:${token}`).toString("base64")
 *   await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
 *     method: "POST",
 *     headers: {
 *       authorization: `Basic ${auth}`,
 *       "content-type": "application/x-www-form-urlencoded",
 *     },
 *     body: new URLSearchParams({ To: `+92${to.slice(1)}`, From: fromNumber, Body: message }),
 *   })
 */
async function sendViaProvider(_to: string, _message: string): Promise<boolean> {
  if (!process.env.SMS_API_KEY) return false;
  // Not wired up yet — see the comment above.
  return false;
}

export async function sendSms(to: string, message: string): Promise<void> {
  const sent = await sendViaProvider(to, message);
  if (!sent) await sendToOutbox(to, message);
}

/**
 * The verification text.
 *
 * Kept deliberately short: many Pakistani networks charge per 160 characters,
 * and a long message costs more for no benefit. It names the shop so the
 * recipient knows what the code is for, and warns against sharing it, because
 * "read me the code you just got" is the oldest trick there is.
 */
export function verificationSms(code: string) {
  return `${code} is your ${site.name} verification code. It expires in 10 minutes. Never share it with anyone.`;
}
