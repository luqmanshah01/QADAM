import "dotenv/config";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";

import { products } from "../src/data/products";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";

/**
 * SEEDING
 *
 * Fills an empty database with the twelve products we already had as dummy
 * data, plus one admin account so there is somebody who can log in.
 *
 * Running it twice is safe: it clears the catalogue first. It deliberately
 * does NOT clear orders, because wiping real orders to reload sample products
 * would be a very expensive mistake to make by accident.
 *
 *   npm run db:seed
 */

/*
  Pick the adapter from the URL, exactly as src/lib/db.ts does. Hardcoding the
  SQLite one here meant the seed broke the moment the project moved to Postgres.
*/
const url = process.env.DATABASE_URL ?? "file:./dev.db";
const adapter = url.startsWith("postgres")
  ? new PrismaPg({ connectionString: url })
  : new PrismaBetterSqlite3({ url });

const db = new PrismaClient({ adapter });

async function seedCatalogue() {
  // Images and variants are removed automatically by the cascade rules.
  await db.cartItem.deleteMany();
  await db.product.deleteMany();

  for (const product of products) {
    await db.product.create({
      data: {
        slug: product.slug,
        title: product.title,
        description: product.description,
        category: product.category,
        price: product.price,
        compareAtPrice: product.compareAtPrice ?? null,
        costPrice: product.costPrice,
        sku: product.sku,
        isActive: product.isActive,
        images: {
          create: product.images.map((url, position) => ({ url, position })),
        },
        variants: {
          create: product.variants.map((variant) => ({
            size: variant.size,
            colour: variant.colour,
            stock: variant.stock,
            sku: variant.sku,
          })),
        },
      },
    });
  }

  const variants = await db.productVariant.count();
  console.log(`  ${products.length} products, ${variants} variants`);
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.log("  ! ADMIN_EMAIL / ADMIN_PASSWORD not set in .env — no admin created");
    return;
  }

  const passwordHash = await hashPassword(password);

  // `upsert` means: update if this email already exists, otherwise create it.
  // Re-seeding therefore resets the admin password rather than failing.
  await db.user.upsert({
    where: { email },
    update: { passwordHash, role: "admin" },
    create: { email, name: "Store Admin", passwordHash, role: "admin" },
  });

  console.log(`  admin account ready: ${email}`);
}

async function main() {
  console.log("Seeding database…");
  await seedCatalogue();
  await seedAdmin();
  console.log("Done.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
