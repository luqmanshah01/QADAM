/** Tests for customer accounts: register, sign in, profile, order history. */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0, failed = 0;

const check = (name, cond, detail="") => {
  if (cond) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}${detail?` — ${detail}`:""}`); }
};

/** Each "browser" keeps its own cookie jar, like separate people. */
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

const stamp = process.env.TEST_STAMP ?? `${Date.now()}`;
const email = `customer${stamp}@example.com`;
// A different number each run, otherwise the 3-orders-per-day guard blocks us.
const phone = `03${String(stamp).slice(-9)}`;

console.log("Customer accounts\n" + "=".repeat(50));

const alice = browser();

console.log("\nRegistration");
let r = await alice("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "A", email, password: "short" }) });
check("rejects a name that is too short and a weak password", r.status === 422);

r = await alice("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Ayesha Malik", email: "not-an-email", password: "longenough123" }) });
check("rejects an invalid email", r.status === 422);

r = await alice("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Ayesha Malik", email, password: "longenough123", phone }) });
check("creates the account and signs them in", r.status === 201, `status ${r.status}`);
check("new accounts are always customers, never admin", r.body?.data?.role === "customer");

r = await alice("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Someone Else", email, password: "longenough123" }) });
check("refuses a duplicate email", r.status === 409);

console.log("\nRole cannot be self-assigned");
const mallory = browser();
r = await mallory("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Mallory Khan", email: `mallory${stamp}@example.com`,
    password: "longenough123", role: "admin" }) });
check("sending role:admin during registration is ignored", r.body?.data?.role === "customer");
r = await mallory("/api/admin/orders");
check("and that account cannot reach the admin area", r.status === 403);

console.log("\nProfile");
r = await alice("/api/account/profile");
check("signed-in customer can read their profile", r.status === 200 && r.body.data.email === email);
r = await alice("/api/account/profile", { method: "PATCH",
  body: JSON.stringify({ name: "Ayesha Malik", phone, address: "House 5, Street 2, Gulberg", city: "Lahore" }) });
check("can save delivery details", r.status === 200 && r.body.data.city === "Lahore");
r = await alice("/api/account/profile", { method: "PATCH",
  body: JSON.stringify({ name: "Ayesha Malik", city: "Dubai" }) });
check("saved city is not validated against delivery list (free text)", r.status === 200);

const stranger = browser();
r = await stranger("/api/account/profile");
check("a signed-out visitor cannot read a profile", r.status === 401);

console.log("\nOrders are linked to the account");
const products = (await alice("/api/products")).body.data;
const variant = products[0].variants.find(v => v.stock > 0);
r = await alice("/api/orders", { method: "POST", body: JSON.stringify({
  name: "Ayesha Malik", phone, address: "House 5, Street 2, Gulberg", city: "Lahore",
  items: [{ variantId: variant.id, quantity: 1 }] }) });
check("signed-in customer can place an order", r.status === 201, `status ${r.status}`);
const orderNumber = r.body?.data?.orderNumber;

r = await alice("/api/account/orders");
check("the order appears in their history",
  r.body?.data?.some(o => o.orderNumber === orderNumber), `got ${r.body?.data?.length} orders`);

r = await stranger("/api/account/orders");
check("a stranger cannot list somebody else's orders", r.status === 401);

const bob = browser();
await bob("/api/auth/register", { method: "POST",
  body: JSON.stringify({ name: "Bilal Ahmed", email: `bob${stamp}@example.com`, password: "longenough123" }) });
r = await bob("/api/account/orders");
check("a different customer sees none of Ayesha's orders",
  !r.body?.data?.some(o => o.orderNumber === orderNumber));

console.log("\nChanging password");
r = await alice("/api/auth/change-password", { method: "POST",
  body: JSON.stringify({ currentPassword: "wrong-password", newPassword: "brandnewpass123" }) });
check("refuses without the current password", r.status === 401);

r = await alice("/api/auth/change-password", { method: "POST",
  body: JSON.stringify({ currentPassword: "longenough123", newPassword: "brandnewpass123" }) });
check("changes the password when the current one is right", r.status === 200);

r = await alice("/api/account/profile");
check("changing the password signs every session out", r.status === 401);

const alice2 = browser();
r = await alice2("/api/auth/login", { method: "POST",
  body: JSON.stringify({ email, password: "brandnewpass123" }) });
check("the new password works", r.status === 200);
r = await alice2("/api/auth/login", { method: "POST",
  body: JSON.stringify({ email, password: "longenough123" }) });
check("the old password no longer works", r.status === 401);

console.log("\n" + "=".repeat(50));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
