/** Tests for product search and the admin reports figures. */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0, failed = 0;
const check = (n,c,d="") => c ? (passed++, console.log(`  PASS  ${n}`)) : (failed++, console.log(`  FAIL  ${n}${d?` — ${d}`:""}`));

let cookie = "";
const api = async (path, options={}) => {
  const r = await fetch(BASE+path, { ...options, headers:{ "content-type":"application/json", ...(cookie&&{cookie}), ...options.headers }});
  const sc = r.headers.getSetCookie?.() ?? [];
  if (sc.length) cookie = sc.map(c=>c.split(";")[0]).join("; ");
  let body=null; try{ body=await r.json(); }catch{}
  return { status:r.status, body };
};

console.log("Search\n" + "=".repeat(50) + "\n");

let r = await api("/api/search?q=a");
check("one letter returns nothing and says why", r.body.data.results.length === 0 && Boolean(r.body.data.message));

r = await api("/api/search?q=leather");
check("finds products by a word in the name", r.body.data.results.length > 0, `got ${r.body.data.results.length}`);
check("the leather derby ranks first",
  r.body.data.results[0]?.slug === "oxford-leather-derby", `got ${r.body.data.results[0]?.slug}`);

r = await api("/api/search?q=LEATHER");
check("search is case-insensitive", r.body.data.results.length > 0);

r = await api("/api/search?q=hoodie");
check("finds the hoodie", r.body.data.results.some(p => p.slug === "fleece-hoodie"));

r = await api("/api/search?q=QD-SH-001");
check("finds a product by its code", r.body.data.results.some(p => p.slug === "oxford-leather-derby"));

// Deliberately a word that appears in no title, description, code or category.
// "Karachi" looks like a safe miss but is genuinely in a product description.
r = await api("/api/search?q=helicopter");
check("a word that matches nothing returns an empty list", r.body.data.results.length === 0,
  `matched ${r.body.data.results.map(p => p.slug).join(", ")}`);

r = await api("/api/search?q=cotton");
check("results carry a stock flag", typeof r.body.data.results[0]?.inStock === "boolean");
check("results never include cost price", !JSON.stringify(r.body).includes("costPrice"));

console.log("\nReports\n" + "=".repeat(50) + "\n");

r = await api("/api/admin/stats");
check("stats are refused when signed out", r.status === 403);

await api("/api/auth/login", { method:"POST",
  body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });

r = await api("/api/admin/stats?days=30");
const s = r.body.data;
check("admin can read the stats", r.status === 200);
check("covers the requested window", s.days === 30);
check("daily series has one entry per day", s.daily.length === 30, `got ${s.daily.length}`);

check("revenue counts DELIVERED orders only",
  s.money.revenue === 0 || s.orders.delivered > 0,
  `revenue ${s.money.revenue} with ${s.orders.delivered} delivered`);

check("gross profit is revenue minus cost of goods",
  s.money.grossProfit === s.money.revenue - s.money.cogs);

check("net subtracts the wasted delivery",
  s.money.netAfterWaste === s.money.grossProfit - s.money.wastedDelivery);

check("RTO is null until 5 orders have settled",
  s.settledOrders >= 5 ? s.rtoRate !== null : s.rtoRate === null,
  `settled ${s.settledOrders}, rate ${s.rtoRate}`);

if (s.rtoRate !== null) {
  const expected = Math.round((s.orders.lost / s.settledOrders) * 100);
  check("RTO rate is lost / settled, not lost / all orders", s.rtoRate === expected,
    `got ${s.rtoRate}, expected ${expected}`);
}

check("order counts add up",
  s.orders.delivered + s.orders.lost + s.orders.open === s.orders.total,
  `${s.orders.delivered}+${s.orders.lost}+${s.orders.open} vs ${s.orders.total}`);

r = await api("/api/admin/stats?days=9999");
check("an absurd range is clamped, not accepted", r.body.data.days === 365, `got ${r.body.data.days}`);

r = await api("/api/admin/stats?days=7");
check("a shorter window returns fewer days", r.body.data.daily.length === 7);

console.log("\n" + "=".repeat(50));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
