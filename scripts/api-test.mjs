/**
 * API TESTS
 *
 * Checks that each endpoint does the right thing — and, just as importantly,
 * refuses to do the wrong thing. Most of these test a refusal, because that is
 * where a shop loses money: prices sent from the browser, stock sold twice,
 * one customer reading another customer's address.
 *
 * The dev server must be running.
 *
 *   npm run test:api
 */

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function section(title) {
  console.log(`\n${title}`);
}

/** Remembers cookies between requests, the way a browser would. */
let cookieJar = "";

async function api(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(cookieJar && { cookie: cookieJar }),
      ...options.headers,
    },
  });

  const setCookie = response.headers.getSetCookie?.() ?? [];
  if (setCookie.length > 0) {
    cookieJar = setCookie.map((c) => c.split(";")[0]).join("; ");
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    // some responses have no body
  }

  return { status: response.status, body };
}

const post = (path, data) => api(path, { method: "POST", body: JSON.stringify(data) });
const patch = (path, data) => api(path, { method: "PATCH", body: JSON.stringify(data) });

function customer(overrides = {}) {
  return {
    name: "Ahmed Raza",
    phone: "0300 111 2233",
    address: "House 12, Street 4, Satellite Town",
    city: "Rawalpindi",
    ...overrides,
  };
}

async function main() {
  console.log(`Testing ${BASE}\n${"=".repeat(50)}`);

  // ---------------------------------------------------------------- catalogue
  section("Catalogue");

  const list = await api("/api/products");
  check("GET /api/products returns 12 products", list.body?.data?.length === 12, `got ${list.body?.data?.length}`);

  const serialised = JSON.stringify(list.body);
  check("cost price is never exposed to the browser", !serialised.includes("costPrice"));

  const shoes = await api("/api/products?category=shoes");
  check("category filter returns only shoes", shoes.body?.data?.every((p) => p.category === "shoes"));

  const one = await api("/api/products/oxford-leather-derby");
  check("GET one product works", one.status === 200 && one.body?.data?.slug === "oxford-leather-derby");

  const missing = await api("/api/products/no-such-thing");
  check("unknown product returns 404", missing.status === 404);

  // ------------------------------------------------------------ placing orders
  section("Placing an order");

  const product = one.body.data;
  const variant = product.variants.find((v) => v.stock >= 2);
  if (!variant) {
    console.error("\n  No variant with stock left. Run: npm run db:seed");
    process.exit(1);
  }
  const stockBefore = variant.stock;

  const bad = await post("/api/orders", {
    ...customer({ phone: "12345" }),
    items: [{ variantId: variant.id, quantity: 1 }],
  });
  check("rejects an invalid phone number", bad.status === 422, `status ${bad.status}`);

  const noItems = await post("/api/orders", { ...customer(), items: [] });
  check("rejects an empty cart", noItems.status === 422);

  const badCity = await post("/api/orders", {
    ...customer({ city: "Dubai" }),
    items: [{ variantId: variant.id, quantity: 1 }],
  });
  check("rejects a city we do not deliver to", badCity.status === 422);

  const tooMany = await post("/api/orders", {
    ...customer(),
    items: [{ variantId: variant.id, quantity: 9999 }],
  });
  check("rejects a quantity above the per-item limit", tooMany.status === 422);

  // The important one: try to dictate the price.
  const tampered = await post("/api/orders", {
    ...customer(),
    items: [{ variantId: variant.id, quantity: 1 }],
    subtotal: 1,
    total: 1,
    deliveryCharge: 0,
  });
  check("accepts the order but ignores prices sent by the browser", tampered.status === 201);

  const tamperedOrder = await api(
    `/api/orders/${tampered.body.data.orderNumber}?phone=03001112233`,
  );
  check(
    "server calculated the real total, not the one sent",
    tamperedOrder.body?.data?.total === product.price + (product.price >= 3000 ? 0 : 250),
    `got ${tamperedOrder.body?.data?.total} for a product costing ${product.price}`,
  );

  const afterOrder = await api("/api/products/oxford-leather-derby");
  const variantAfter = afterOrder.body.data.variants.find((v) => v.id === variant.id);
  check(
    "stock went down by exactly the amount ordered",
    variantAfter.stock === stockBefore - 1,
    `${stockBefore} -> ${variantAfter.stock}`,
  );

  // ------------------------------------------------------------------ tracking
  section("Tracking an order");

  const orderNumber = tampered.body.data.orderNumber;

  const noPhone = await api(`/api/orders/${orderNumber}`);
  check("refuses to look up an order without a phone number", noPhone.status === 400);

  const wrongPhone = await api(`/api/orders/${orderNumber}?phone=03119999999`);
  check("refuses a wrong phone number", wrongPhone.status === 404);

  const rightPhone = await api(`/api/orders/${orderNumber}?phone=%2B92%20300%20111%202233`);
  check("finds the order when the phone is typed in +92 form", rightPhone.status === 200);

  // ------------------------------------------------------------ authorisation
  section("Authentication and authorisation");

  const beforeLogin = await api("/api/admin/orders");
  check("admin orders are refused when not signed in", beforeLogin.status === 403);

  const me = await api("/api/auth/me");
  check("/me says not signed in", me.status === 401);

  const wrongPassword = await post("/api/auth/login", {
    email: process.env.ADMIN_EMAIL,
    password: "definitely-not-the-password",
  });
  check("wrong password is rejected", wrongPassword.status === 401);

  const unknownEmail = await post("/api/auth/login", {
    email: "nobody@example.com",
    password: "whatever",
  });
  check(
    "unknown email gives the identical error as a wrong password",
    unknownEmail.status === 401 && unknownEmail.body?.error === wrongPassword.body?.error,
  );

  const login = await post("/api/auth/login", {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  check("correct password signs in", login.status === 200 && login.body?.data?.role === "admin");

  const afterLogin = await api("/api/admin/orders");
  check("admin orders are allowed once signed in", afterLogin.status === 200);
  check("admin can see the order that was placed", afterLogin.body?.data?.orders?.length >= 1);

  // ------------------------------------------------------ cancelling restores stock
  section("Business rules");

  const beforeCancel = await api("/api/products/oxford-leather-derby");
  const stockPreCancel = beforeCancel.body.data.variants.find((v) => v.id === variant.id).stock;

  const cancel = await patch(`/api/admin/orders/${orderNumber}`, { status: "cancelled" });
  check("admin can cancel an order", cancel.status === 200);

  const afterCancel = await api("/api/products/oxford-leather-derby");
  const stockPostCancel = afterCancel.body.data.variants.find((v) => v.id === variant.id).stock;
  check(
    "cancelling puts the stock back",
    stockPostCancel === stockPreCancel + 1,
    `${stockPreCancel} -> ${stockPostCancel}`,
  );

  // Rate limit — a fresh number so earlier tests do not interfere.
  const spamPhone = "0300 777 8899";
  let lastStatus = 0;
  for (let i = 0; i < 4; i++) {
    const attempt = await post("/api/orders", {
      ...customer({ phone: spamPhone }),
      items: [{ variantId: variant.id, quantity: 1 }],
    });
    lastStatus = attempt.status;
  }
  check("a fourth order from the same number in a day is blocked", lastStatus === 429, `got ${lastStatus}`);

  const logout = await post("/api/auth/logout", {});
  check("logout succeeds", logout.status === 200);

  const afterLogout = await api("/api/admin/orders");
  check("admin is locked out again after logout", afterLogout.status === 403);

  // ------------------------------------------------------------------- summary
  console.log(`\n${"=".repeat(50)}`);
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
