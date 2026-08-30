/** Tests for the forgotten-password flow. */
import { readFile } from "node:fs/promises";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0, failed = 0;
const check = (n,c,d="") => c ? (passed++, console.log(`  PASS  ${n}`)) : (failed++, console.log(`  FAIL  ${n}${d?` — ${d}`:""}`));
const wait = ms => new Promise(r => setTimeout(r, ms));

function browser() {
  let cookie = "";
  return async (path, options = {}) => {
    const r = await fetch(BASE + path, { ...options,
      headers: { "content-type": "application/json", ...(cookie && { cookie }), ...options.headers } });
    const sc = r.headers.getSetCookie?.() ?? [];
    if (sc.length) cookie = sc.map(c => c.split(";")[0]).join("; ");
    let body = null; try { body = await r.json(); } catch {}
    return { status: r.status, body };
  };
}

/**
 * Finds the newest reset link sent TO A PARTICULAR ADDRESS.
 *
 * The outbox is a shared log that keeps growing across runs, so "the last link
 * in the file" is not reliably this test's link. Under the full suite the
 * server is busier, the append lands a moment later, and the old approach
 * silently picked up a stale link from a previous run — which then failed
 * validation and looked like a broken feature rather than a flaky test.
 *
 * Scoping to the recipient and polling until it appears removes both problems.
 * `notEqualTo` lets the rotation test wait for a genuinely new link rather
 * than re-reading the previous one.
 */
async function resetLinkFor(recipient, { notEqualTo = null, timeoutMs = 8000 } = {}) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const log = await readFile(".mail/outbox.log", "utf8").catch(() => "");
    const blocks = log.split("=".repeat(70)).filter(b => b.includes(`To: ${recipient}`));
    const token = (blocks.at(-1) ?? "").match(/\/account\/reset\/([a-f0-9]{64})/)?.[1] ?? null;

    if (token && token !== notEqualTo) return token;
    await wait(100);
  }

  return null;
}

const stamp = Date.now();
const email = `reset${stamp}@example.com`;
console.log("Forgotten password\n" + "=".repeat(50));

const person = browser();
await person("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Reset Tester", email, password: "originalpass123" }) });
await person("/api/auth/logout", { method: "POST" });

console.log("\nAsking for a link");
let r = await person("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: "nope" }) });
check("rejects a malformed email", r.status === 422);

const unknown = await person("/api/auth/forgot-password", { method: "POST",
  body: JSON.stringify({ email: `nobody${stamp}@example.com` }) });
const known = await person("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
check("unknown email returns 200, same as a known one", unknown.status === 200 && known.status === 200);
check("and the message is byte-for-byte identical",
  JSON.stringify(unknown.body) === JSON.stringify(known.body));

const token = await resetLinkFor(email);
check("a reset link was generated", Boolean(token));

console.log("\nUsing the link");
r = await person(`/api/auth/reset-password?token=${token}`);
check("the link reports itself valid", r.body.data.valid === true);

r = await person("/api/auth/reset-password", { method: "POST",
  body: JSON.stringify({ token: "f".repeat(64), password: "newpassword123" }) });
check("an invented token is refused", r.status === 400);

r = await person("/api/auth/reset-password", { method: "POST",
  body: JSON.stringify({ token, password: "short" }) });
check("a too-short new password is refused", r.status === 422);

r = await person("/api/auth/reset-password", { method: "POST",
  body: JSON.stringify({ token, password: "newpassword123" }) });
check("the password is changed", r.status === 200, `status ${r.status}`);

console.log("\nAfter the reset");
r = await person("/api/auth/reset-password", { method: "POST",
  body: JSON.stringify({ token, password: "thirdpassword123" }) });
check("the same link cannot be used twice", r.status === 400);

const fresh = browser();
r = await fresh("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password: "originalpass123" }) });
check("the old password no longer works", r.status === 401);
r = await fresh("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password: "newpassword123" }) });
check("the new password works", r.status === 200);

console.log("\nResetting throws out anyone already signed in");
const victim = browser();
const email2 = `hijack${stamp}@example.com`;
await victim("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Session Tester", email: email2, password: "originalpass123" }) });
r = await victim("/api/account/profile");
check("they are signed in to start with", r.status === 200);

const owner = browser();
await owner("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: email2 }) });
const token2 = await resetLinkFor(email2);
await owner("/api/auth/reset-password", { method: "POST",
  body: JSON.stringify({ token: token2, password: "reclaimed123456" }) });

r = await victim("/api/account/profile");
check("the existing session is dead after a reset", r.status === 401, `status ${r.status}`);

console.log("\nOnly the newest link works");
await owner("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
// This address already has an earlier link in the outbox, so wait for one that
// is genuinely new rather than re-reading the token used further up.
const first = await resetLinkFor(email, { notEqualTo: token });
await owner("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
const second = await resetLinkFor(email, { notEqualTo: first });
check("two requests give two different links", first !== second);
r = await owner(`/api/auth/reset-password?token=${first}`);
check("asking again cancels the earlier link", r.body.data.valid === false);
r = await owner(`/api/auth/reset-password?token=${second}`);
check("the newest link still works", r.body.data.valid === true);

console.log("\n" + "=".repeat(50));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
