/**
 * Tests for product management.
 * Most check a refusal — deleting a product that has orders, editing someone
 * else's variant, letting a non-admin through.
 */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0, failed = 0, cookie = "";

const check = (name, cond, detail="") => {
  if (cond) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}${detail?` — ${detail}`:""}`); }
};

async function api(path, options = {}) {
  const r = await fetch(BASE + path, {
    ...options,
    headers: { "content-type": "application/json", ...(cookie && { cookie }), ...options.headers },
  });
  const sc = r.headers.getSetCookie?.() ?? [];
  if (sc.length) cookie = sc.map(c => c.split(";")[0]).join("; ");
  let body = null; try { body = await r.json(); } catch {}
  return { status: r.status, body };
}

const sample = (over = {}) => ({
  slug: "test-widget", title: "Test Widget",
  description: "A product created purely by the automated tests.",
  category: "shoes", price: 5000, compareAtPrice: null, costPrice: 2000,
  sku: "TEST-001", isActive: true, images: ["/products/oxford-leather-derby-1.jpg"],
  variants: [{ size: "42", colour: "Black", stock: 5, sku: "TEST-001-BLK-42" }],
  ...over,
});

console.log("Product management\n" + "=".repeat(50) + "\n");

console.log("Authorisation");
let r = await api("/api/admin/products");
check("listing products is refused when signed out", r.status === 403);
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample()) });
check("creating a product is refused when signed out", r.status === 403);

r = await api("/api/auth/login", { method: "POST",
  body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });
check("admin signs in", r.status === 200);

console.log("\nReading");
r = await api("/api/admin/products");
check("admin sees all products", r.body?.data?.length >= 12, `got ${r.body?.data?.length}`);
check("admin DOES see cost price", r.body.data[0].costPrice > 0);
const publicList = await api("/api/products");
check("public list still hides cost price", !JSON.stringify(publicList.body).includes("costPrice"));

console.log("\nValidation");
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample({ slug: "Bad Slug!" })) });
check("rejects a web address with spaces and symbols", r.status === 422);
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample({ price: 0 })) });
check("rejects a zero price", r.status === 422);
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample({ compareAtPrice: 100 })) });
check("rejects a 'was' price lower than the selling price", r.status === 422);
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample({ images: [] })) });
check("rejects a product with no photo", r.status === 422);
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample({
  variants: [{ size: "42", colour: "Black", stock: 1, sku: "A" }, { size: "42", colour: "Black", stock: 2, sku: "B" }] })) });
check("rejects the same size and colour twice", r.status === 422);
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample({ slug: "oxford-leather-derby" })) });
check("rejects a web address already in use", r.status === 409);

console.log("\nCreating");
r = await api("/api/admin/products", { method: "POST", body: JSON.stringify(sample()) });
check("creates a product", r.status === 201, `status ${r.status}`);
const created = r.body?.data;
const onSite = await api("/api/products/test-widget");
check("it appears in the public shop immediately", onSite.status === 200);

console.log("\nEditing");
r = await api(`/api/admin/products/${created.id}`, { method: "PUT", body: JSON.stringify(sample({
  title: "Test Widget Renamed", price: 6000,
  variants: [
    { id: created.variants[0].id, size: "42", colour: "Black", stock: 9, sku: "TEST-001-BLK-42" },
    { size: "43", colour: "Black", stock: 4, sku: "TEST-001-BLK-43" },
  ] })) });
check("saves an edit", r.status === 200);
const after = await api("/api/products/test-widget");
check("price changed on the public page", after.body.data.price === 6000);
check("a new size was added", after.body.data.variants.length === 2);
check("stock updated on the existing size",
  after.body.data.variants.find(v => v.size === "42").stock === 9);

console.log("\nHiding");
r = await api(`/api/admin/products/${created.id}`, { method: "PUT", body: JSON.stringify(sample({ isActive: false })) });
const hidden = await api("/api/products/test-widget");
check("a hidden product disappears from the shop", hidden.status === 404);
await api(`/api/admin/products/${created.id}`, { method: "PUT", body: JSON.stringify(sample({ isActive: true })) });

console.log("\nStock");
const fresh = await api(`/api/admin/products/${created.id}`);
r = await api(`/api/admin/products/${created.id}/stock`, { method: "PATCH",
  body: JSON.stringify({ variants: [{ id: fresh.body.data.variants[0].id, stock: 77 }] }) });
check("stock-only update works", r.status === 200 && r.body.data.variants.some(v => v.stock === 77));
const otherProduct = await api("/api/products/oxford-leather-derby");
r = await api(`/api/admin/products/${created.id}/stock`, { method: "PATCH",
  body: JSON.stringify({ variants: [{ id: otherProduct.body.data.variants[0].id, stock: 1 }] }) });
check("refuses to change a size belonging to another product", r.status === 400);

console.log("\nDeleting");
r = await api(`/api/admin/products/${created.id}`, { method: "DELETE" });
check("deletes a product that was never ordered", r.status === 200 && r.body.data.deleted === true);
const gone = await api("/api/products/test-widget");
check("it is gone from the shop", gone.status === 404);

const realOne = (await api("/api/admin/products")).body.data.find(p => p.timesOrdered > 0);
if (realOne) {
  r = await api(`/api/admin/products/${realOne.id}`, { method: "DELETE" });
  check("a product with orders is hidden, not deleted",
    r.status === 200 && r.body.data.deleted === false && r.body.data.hidden === true);
  await api(`/api/admin/products/${realOne.id}`, { method: "PUT", body: JSON.stringify({
    slug: realOne.slug, title: realOne.title, description: realOne.description,
    category: realOne.category, price: realOne.price, compareAtPrice: realOne.compareAtPrice,
    costPrice: realOne.costPrice, sku: realOne.sku, isActive: true,
    images: realOne.images, variants: realOne.variants.map(v => ({ id: v.id, size: v.size, colour: v.colour, stock: v.stock, sku: v.sku })) }) });
  check("and can be restored", (await api(`/api/products/${realOne.slug}`)).status === 200);
} else {
  console.log("  SKIP  no ordered product available to test against");
}

console.log("\n" + "=".repeat(50));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
