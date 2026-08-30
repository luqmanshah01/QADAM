# Putting the shop online

Right now the site runs only on your computer. This is everything needed to
put it on the internet, in the order it has to happen.

Read the whole page once before starting. Two of these steps cost money, and
one of them (the Meta Pixel) is much harder to fix after you have already run
adverts.

---

## What it will cost

| Thing | Free option | When you outgrow it |
|---|---|---|
| Hosting | Vercel Hobby — free | ~$20/month at real traffic |
| Database | Neon free tier — 0.5 GB | ~$19/month |
| Photo storage | Cloudinary free — 25 GB/month | ~$99/month, far away |
| Domain | — | ~$10–15/year (`.pk` from PKNIC) |
| Email | Resend — 3,000/month free | — |
| SMS | none | ~Rs 1–2 per message |

**You can launch for the price of a domain name.** Everything else has a free
tier that a new shop will not exhaust.

---

## Step 1 — A real database

SQLite is one file on one machine. Hosting runs several machines and replaces
them constantly, so that file would vanish, taking your orders with it.

1. Sign up at **neon.tech** (free, no card). Choose a region — **Singapore** is
   the closest to Pakistan.
2. Copy the connection string. It looks like:
   `postgresql://user:password@ep-xyz.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
3. In `prisma/schema.prisma`, change one word:
   ```prisma
   datasource db {
     provider = "postgresql"   // was "sqlite"
   }
   ```
4. Put the connection string in `.env` as `DATABASE_URL`.
5. Create the tables and load the products:
   ```
   npx prisma migrate deploy
   npm run db:seed
   ```

Nothing else changes. `src/lib/db.ts` already picks the right driver from the
URL, and no query in the project uses anything SQLite-specific.

> **Before you switch:** your current orders live in `dev.db` and will not come
> across. That is fine now — they are all test data — but do it before you take
> a real order, not after.

---

## Step 2 — Photo storage

Uploads currently write into `public/`. On Vercel that folder is **read-only**,
so an upload would appear to work and then silently vanish on the next deploy.

1. Sign up at **cloudinary.com** (free, no card).
2. Settings → Upload → Add upload preset → set **Signing Mode: Unsigned**. Name
   it something like `qadam_products`.
3. Add to `.env`:
   ```
   CLOUDINARY_CLOUD_NAME="your-cloud-name"
   CLOUDINARY_UPLOAD_PRESET="qadam_products"
   ```
4. Allow the images through in `next.config.ts`:
   ```ts
   images: {
     remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
   }
   ```

The upload endpoint switches over on its own once those variables exist.

---

## Step 3 — Meta Pixel — do this BEFORE your first advert

An advert with no pixel spends money and teaches Facebook nothing. You cannot
recover that data afterwards.

1. **business.facebook.com** → Events Manager → Connect data source → Web.
2. Copy the **Pixel ID**.
3. Same screen → Settings → Conversions API → **Generate access token**.
4. Add to `.env`:
   ```
   NEXT_PUBLIC_META_PIXEL_ID="123456789"
   META_PIXEL_ID="123456789"
   META_CAPI_ACCESS_TOKEN="EAAxxxxx"
   ```
5. Test it: Events Manager → **Test events** → copy the test code into
   `META_TEST_EVENT_CODE`, place an order, and watch the events arrive.
   **Remove that variable before going live.**

You should see `PageView`, `ViewContent`, `AddToCart`, `InitiateCheckout` and
`Purchase`. Purchase arrives twice — once from the browser, once from the
server — and Meta merges them because both carry the order number as the event
id. If they ever stop merging, every sale counts double and every advert looks
twice as good as it is.

For TikTok, the same idea: get a pixel ID from TikTok Ads Manager and set
`NEXT_PUBLIC_TIKTOK_PIXEL_ID`.

**Meta will not approve the ad account without your policy pages.** They are
already built at `/policies/returns`, `/shipping`, `/privacy` and `/terms` —
but read them first. They are drafts, not legal advice.

---

## Step 4 — Email

Password reset links currently print to the terminal, which nobody but you can
read.

1. Sign up at **resend.com**, verify your domain (a few DNS records).
2. Add `RESEND_API_KEY` and `EMAIL_FROM` to `.env`.
3. Fill in `sendViaProvider` in `src/lib/mailer.ts` — the exact code is in a
   comment there.

---

## Step 5 — Deploy

1. Put the code on GitHub:
   ```
   git init
   git add .
   git commit -m "Qadam store"
   ```
   Then create an empty repo on github.com and follow its push instructions.
   **Check that `.env` is not in the commit** — `git status` should never list it.

2. **vercel.com** → New Project → import the repo.

3. Add every variable from `.env` under Settings → Environment Variables.
   **`SESSION_SECRET` must be a new value, not the one from your laptop.**
   Set `NEXT_PUBLIC_SITE_URL` to your real address.

4. Deploy. First build takes a few minutes.

5. Check `https://yourdomain.pk/api/health`. It reports which pieces are live:
   ```json
   { "ready": { "database": "postgres", "imageStorage": "cloudinary",
                "metaPixel": true, "metaConversionsApi": true } }
   ```
   Anything still saying "development only" is not ready.

---

## Step 6 — Domain

`.pk` domains come from **PKNIC** (pknic.net.pk), around Rs 3,000/year. A
`.com` from Namecheap is about $10 and simpler to set up.

Add it in Vercel → Settings → Domains and follow the DNS instructions.

---

## Before you take a single real order

- [ ] `/api/health` shows postgres and cloudinary
- [ ] Placed a test order on the live site and received it in the admin panel
- [ ] Changed the admin password from the seeded one
- [ ] Read all four policy pages and corrected anything untrue
- [ ] **Replaced the stock product photos with your supplier's real ones**
- [ ] Meta Test Events shows a Purchase, counted once and not twice
- [ ] Removed `META_TEST_EVENT_CODE`
- [ ] `RATE_LIMIT_DISABLED` is not set to 1 in production

That fifth one is the expensive one. The current photos are stock images of
*similar* products. On Cash on Delivery, a customer who opens the parcel and
sees something different refuses it — and you pay the delivery both ways.

---

## Keeping it alive

**Backups.** Neon keeps point-in-time backups on paid plans; on the free tier,
export weekly:
```
npx prisma db pull
pg_dump "$DATABASE_URL" > backup-$(date +%F).sql
```

**Errors.** Nothing currently alerts you when something breaks for a customer.
Sentry has a free tier and is the usual next step.

**Updates.** `npm audit` occasionally; `npm run test` before every deploy.
