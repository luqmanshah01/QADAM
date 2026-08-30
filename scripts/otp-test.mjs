/** Tests for phone verification. */
import { readFile } from "node:fs/promises";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0, failed = 0;
const check = (n,c,d="") => c ? (passed++, console.log(`  PASS  ${n}`)) : (failed++, console.log(`  FAIL  ${n}${d?` — ${d}`:""}`));
const wait = ms => new Promise(r => setTimeout(r, ms));

const api = async (path, options={}) => {
  const r = await fetch(BASE + path, { ...options, headers: { "content-type":"application/json", ...options.headers }});
  let body=null; try { body = await r.json(); } catch {}
  return { status: r.status, body };
};

/**
 * Reads the code out of the local SMS outbox.
 *
 * Retries, because the endpoint answers before the log file has finished being
 * written. A single read with a fixed pause passed almost always and failed
 * occasionally, which is the worst kind of test — it teaches you to ignore
 * failures.
 */
async function latestCode(phone, attempts = 20) {
  for (let i = 0; i < attempts; i++) {
    try {
      const log = await readFile(".mail/sms.log", "utf8");
      const blocks = log.split("=".repeat(60)).filter(b => b.includes(`To: ${phone}`));
      const code = (blocks.at(-1) ?? "").match(/(\d{6}) is your/)?.[1];
      if (code) return code;
    } catch {
      // file not created yet on the very first run
    }
    await wait(150);
  }
  return null;
}

const stamp = Date.now();
const phone = `03${String(stamp).slice(-9)}`;
console.log("Phone verification\n" + "=".repeat(50));

console.log("\nSending a code");
let r = await api("/api/otp/send", { method:"POST", body: JSON.stringify({ phone: "12345" }) });
check("rejects a number that is not a Pakistani mobile", r.status === 422);

r = await api("/api/otp/send", { method:"POST", body: JSON.stringify({ phone }) });
check("sends a code to a valid number", r.status === 200, `status ${r.status}`);
await wait(400);
const code = await latestCode(phone);
check("a 6-digit code reached the outbox", /^\d{6}$/.test(code ?? ""), `got ${code}`);
// Compare against the real code — the phone number itself contains six digits,
// so a bare /\d{6}/ match reports a leak that is not there.
check("the code is NOT returned to the browser", !JSON.stringify(r.body).includes(code ?? "@@"));

console.log("\nVerifying");
r = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone, code: "abc" }) });
check("rejects a non-numeric code", r.status === 422);

const wrong = code === "000000" ? "111111" : "000000";
r = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone, code: wrong }) });
check("rejects a wrong code", r.status === 400);
check("and says how many attempts remain", (r.body.fields?.code ?? "").includes("attempts left"));

r = await api(`/api/otp/verify?phone=${phone}`);
check("still reports unverified after a wrong guess", r.body.data.verified === false);

r = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone, code }) });
check("accepts the right code", r.status === 200, `status ${r.status}`);

r = await api(`/api/otp/verify?phone=${phone}`);
check("now reports verified", r.body.data.verified === true);

console.log("\nBrute force");
const bfPhone = `03${String(stamp+1).slice(-9)}`;
await api("/api/otp/send", { method:"POST", body: JSON.stringify({ phone: bfPhone }) });
let lastStatus = 0, lastMsg = "";
for (let i = 0; i < 6; i++) {
  const attempt = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone: bfPhone, code: "999999" }) });
  lastStatus = attempt.status; lastMsg = attempt.body?.error ?? "";
}
check("locks the code after 5 wrong guesses", lastStatus === 429, `status ${lastStatus}, "${lastMsg}"`);

await wait(300);
const realCode = await latestCode(bfPhone);
r = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone: bfPhone, code: realCode }) });
check("even the RIGHT code is refused after lockout", r.status === 429, `status ${r.status}`);

console.log("\nToo many codes for one number");
const spam = `03${String(stamp+2).slice(-9)}`;
let sendStatus = 0;
for (let i = 0; i < 4; i++) {
  const s = await api("/api/otp/send", { method:"POST", body: JSON.stringify({ phone: spam }) });
  sendStatus = s.status;
}
check("a 4th code request for one number is blocked", sendStatus === 429, `status ${sendStatus}`);

console.log("\nAsking again cancels the previous code");
const rot = `03${String(stamp+3).slice(-9)}`;
await api("/api/otp/send", { method:"POST", body: JSON.stringify({ phone: rot }) });
await wait(300);
const firstCode = await latestCode(rot);
await api("/api/otp/send", { method:"POST", body: JSON.stringify({ phone: rot }) });
await wait(300);
const secondCode = await latestCode(rot);
check("the two codes differ", firstCode !== secondCode, `${firstCode} vs ${secondCode}`);
r = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone: rot, code: firstCode }) });
check("the old code no longer works", r.status === 400);
r = await api("/api/otp/verify", { method:"POST", body: JSON.stringify({ phone: rot, code: secondCode }) });
check("the new code works", r.status === 200);

console.log("\nOrders record whether the number was verified");
const products = (await api("/api/products")).body.data;
const variant = products[0].variants.find(v => v.stock > 0);
const orderBody = { name: "OTP Tester", address: "House 3, Street 3, Test Town", city: "Lahore",
  items: [{ variantId: variant.id, quantity: 1 }] };

r = await api("/api/orders", { method:"POST", body: JSON.stringify({ ...orderBody, phone }) });
check("verified customer can order", r.status === 201, `status ${r.status}`);
const verifiedOrder = r.body?.data?.orderNumber;

const unverified = `03${String(stamp+4).slice(-9)}`;
r = await api("/api/orders", { method:"POST", body: JSON.stringify({ ...orderBody, phone: unverified }) });
check("unverified customer can still order (OTP_REQUIRED is off)", r.status === 201, `status ${r.status}`);
const unverifiedOrder = r.body?.data?.orderNumber;

// check the flag landed on each order, via the admin API
const login = await fetch(BASE + "/api/auth/login", { method:"POST", headers:{"content-type":"application/json"},
  body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });
const cookie = login.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
const admin = await (await fetch(BASE + "/api/admin/orders", { headers: { cookie } })).json();
const a = admin.data.orders.find(o => o.orderNumber === verifiedOrder);
const b = admin.data.orders.find(o => o.orderNumber === unverifiedOrder);
check("the verified order is flagged verified", a?.isVerified === true, `got ${a?.isVerified}`);
check("the unverified order is flagged unverified", b?.isVerified === false, `got ${b?.isVerified}`);

console.log("\n" + "=".repeat(50));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
