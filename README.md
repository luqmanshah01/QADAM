# Qadam — online store

An e-commerce shop for the Pakistani market: imported shoes and clothing, sold
**Cash on Delivery**, supplier-shipped.

Built with Next.js 16, TypeScript, Tailwind CSS 4 and Prisma.

---

## Running it

```bash
npm install
cp .env.example .env      # then fill it in — see the notes inside
npx prisma migrate deploy # create the database tables
npm run db:seed           # load the 12 products and the admin account
npm run dev
```

Open <http://localhost:3000>. The admin panel is at `/admin`.

---

## What it does

**For customers**
Browse by category · search · size and colour selection with per-size stock ·
size guide · a cart that follows them between devices · **guest checkout, no
account required** · optional phone verification · order confirmation and
tracking · optional accounts with saved addresses and order history.

**For the shop owner**
Order management with one-tap call and WhatsApp · confirmation-call tracking ·
courier and tracking numbers · full product management with photo upload ·
stock control · reporting built around the numbers a COD shop lives on.

---

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Start the site |
| `npm run build` | Production build |
| `npm test` | All 150 tests (reseeds the database first) |
| `npm run db:studio` | Browse the database visually |
| `npm run db:seed` | Reload products and reset the admin password |
| `npm run links` | Check for dead links |
| `npm run shots` | Screenshot pages at phone, tablet and desktop sizes |
| `npm run photos` | Fetch product photos from Pexels |

---

## How it is put together

```
src/app/             pages and API endpoints
src/components/      UI, grouped by area
src/lib/             business logic, database, validation
prisma/schema.prisma the data structure
scripts/             tests and tooling
```

**`src/lib/site.ts`** holds the shop name, contact details, delivery charge and
city list. Change it there and it changes everywhere.

### Decisions worth knowing

- **Prices are calculated on the server, never accepted from the browser.**
  Checkout sends only which item and how many.
- **Stock is claimed atomically**, so two people clicking Buy in the same moment
  cannot both get the last pair.
- **Orders record the price, title and cost as they were on the day of sale**, so
  changing a price later does not rewrite old receipts.
- **Money is stored as whole rupees** — never decimals, which round badly.
- **Guest checkout is deliberate.** Requiring an account before buying is the
  largest single cause of abandonment in a Pakistani COD shop.

---

## Going live

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** — database, image hosting, Meta Pixel,
domain, and the checklist to run through before taking a real order.

Two things it will not let you forget:

- **The product photos are stock images of similar items.** On Cash on Delivery
  a parcel that does not match the photo gets refused, and the shop pays the
  delivery both ways. Replace them with the supplier's own photos before
  advertising.
- **The policy pages are drafts, not legal advice.** Read them and correct
  anything you cannot honestly stand behind.
