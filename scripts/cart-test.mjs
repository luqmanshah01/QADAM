/** Tests for the server-side cart, including the guest -> account merge. */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0, failed = 0;
const check = (n,c,d="") => c ? (passed++, console.log(`  PASS  ${n}`)) : (failed++, console.log(`  FAIL  ${n}${d?` — ${d}`:""}`));

function browser() {
  let cookie = "";
  return async (path, options = {}) => {
    const r = await fetch(BASE + path, { ...options,
      headers: { "content-type": "application/json", ...(cookie && { cookie }), ...options.headers } });
    const sc = r.headers.getSetCookie?.() ?? [];
    // merge new cookies into the jar rather than replacing it
    if (sc.length) {
      const jar = new Map(cookie ? cookie.split("; ").map(c => c.split("=").slice(0,1).concat(c.split("=").slice(1).join("="))) : []);
      for (const raw of sc) { const [k, ...v] = raw.split(";")[0].split("="); jar.set(k, v.join("=")); }
      cookie = [...jar].map(([k,v]) => `${k}=${v}`).join("; ");
    }
    let body = null; try { body = await r.json(); } catch {}
    return { status: r.status, body };
  };
}

const stamp = Date.now();
console.log("Server-side cart\n" + "=".repeat(50));

const guest = browser();
const products = (await guest("/api/products")).body.data;
const shoe = products.find(p => p.category === "shoes" && p.variants.some(v => v.stock > 2));
const shirt = products.find(p => p.category === "clothes" && p.variants.some(v => v.stock > 2));
const shoeVariant = shoe.variants.find(v => v.stock > 2);
const shirtVariant = shirt.variants.find(v => v.stock > 2);

console.log("\nGuest basket");
let r = await guest("/api/cart");
check("starts empty", r.body.data.count === 0);

r = await guest("/api/cart", { method: "POST", body: JSON.stringify({ variantId: shoeVariant.id, quantity: 1 }) });
check("adds an item", r.status === 200 && r.body.data.count === 1, `count ${r.body?.data?.count}`);
check("returns the recalculated total", r.body.data.total === shoe.price + (shoe.price >= 3000 ? 0 : 250));

r = await guest("/api/cart", { method: "POST", body: JSON.stringify({ variantId: shoeVariant.id, quantity: 1 }) });
check("adding the same size again increases it, not duplicates", r.body.data.lines.length === 1 && r.body.data.count === 2);

r = await guest("/api/cart", { method: "POST", body: JSON.stringify({ variantId: shirtVariant.id, quantity: 1 }) });
check("a second product becomes a second line", r.body.data.lines.length === 2);

r = await guest("/api/cart");
check("the basket persists between requests", r.body.data.count === 3);

console.log("\nLimits and safety");
r = await guest("/api/cart", { method: "POST", body: JSON.stringify({ variantId: shoeVariant.id, quantity: 999 }) });
check("cannot add more than the per-request limit", r.status === 422);

r = await guest("/api/cart", { method: "PATCH", body: JSON.stringify({ variantId: shoeVariant.id, quantity: 10 }) });
check("quantity is capped at real stock",
  r.body.data.lines.find(l => l.variantId === shoeVariant.id).quantity <= shoeVariant.stock);

r = await guest("/api/cart", { method: "POST", body: JSON.stringify({ variantId: "does-not-exist", quantity: 1 }) });
check("rejects an unknown item", r.status === 404);

console.log("\nA different visitor has a different basket");
const other = browser();
r = await other("/api/cart");
check("second visitor's basket is empty", r.body.data.count === 0);

console.log("\nUpdating and removing");
r = await guest("/api/cart", { method: "PATCH", body: JSON.stringify({ variantId: shirtVariant.id, quantity: 3 }) });
check("sets an exact quantity", r.body.data.lines.find(l => l.variantId === shirtVariant.id).quantity === 3);
r = await guest("/api/cart", { method: "PATCH", body: JSON.stringify({ variantId: shirtVariant.id, quantity: 0 }) });
check("quantity zero removes the line", r.body.data.lines.length === 1);
r = await guest(`/api/cart/${shoeVariant.id}`, { method: "DELETE" });
check("delete removes a line", r.body.data.lines.length === 0);

console.log("\nGuest basket survives signing in  <-- the important one");
const shopper = browser();
await shopper("/api/cart", { method: "POST", body: JSON.stringify({ variantId: shoeVariant.id, quantity: 2 }) });
r = await shopper("/api/cart");
check("guest fills a basket", r.body.data.count === 2);

r = await shopper("/api/auth/register", { method: "POST", body: JSON.stringify({
  name: "Cart Tester", email: `cart${stamp}@example.com`, password: "longenough123" }) });
check("they create an account mid-shop", r.status === 201);

r = await shopper("/api/cart");
check("the basket is STILL THERE after signing up", r.body.data.count === 2, `count ${r.body?.data?.count}`);

console.log("\nAnd survives signing out and back in");
await shopper("/api/auth/logout", { method: "POST" });
r = await shopper("/api/auth/login", { method: "POST", body: JSON.stringify({
  email: `cart${stamp}@example.com`, password: "longenough123" }) });
check("signs back in", r.status === 200);
r = await shopper("/api/cart");
check("basket returns with the account", r.body.data.count === 2, `count ${r.body?.data?.count}`);

console.log("\nA fresh device sees the same account basket");
const laptop = browser();
await laptop("/api/auth/login", { method: "POST", body: JSON.stringify({
  email: `cart${stamp}@example.com`, password: "longenough123" }) });
r = await laptop("/api/cart");
check("basket follows the customer to another device", r.body.data.count === 2, `count ${r.body?.data?.count}`);

console.log("\nOrdering empties the basket");
r = await laptop("/api/orders", { method: "POST", body: JSON.stringify({
  name: "Cart Tester", phone: `03${String(stamp).slice(-9)}`,
  address: "House 1, Street 1, Test Town", city: "Lahore",
  items: [{ variantId: shoeVariant.id, quantity: 1 }] }) });
check("order placed", r.status === 201, `status ${r.status}`);
await laptop("/api/cart", { method: "DELETE" });
r = await laptop("/api/cart");
check("basket is empty afterwards", r.body.data.count === 0);

console.log("\n" + "=".repeat(50));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
