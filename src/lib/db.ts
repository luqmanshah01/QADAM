import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * THE DATABASE CONNECTION
 *
 * Everything that touches the database goes through this one client.
 *
 * Which database it talks to is decided by DATABASE_URL:
 *
 *   file:./dev.db          -> SQLite, a single file. Development.
 *   postgresql://…          -> PostgreSQL. What a hosted site needs.
 *
 * SQLite is one file on one machine, so it cannot be shared by the several
 * servers a host runs, and there is nowhere to back it up from. Everything
 * else in the project is written to work with either, so switching is a
 * change to this file and one environment variable — see DEPLOYMENT.md.
 *
 * The odd-looking `globalThis` trick below solves a real problem in
 * development: Next.js reloads your code every time you save a file, and a
 * fresh `new PrismaClient()` on every reload would open a new database
 * connection each time until the database refuses to open any more. Storing it
 * on `globalThis` means the reload finds the existing one and reuses it.
 */

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const url = process.env.DATABASE_URL ?? "file:./dev.db";

export const usingPostgres = url.startsWith("postgres");

function createClient(): PrismaClient {
  /*
    Both adapters are imported normally rather than loaded on demand.

    A dynamic import looks tidier, but the build tool resolves imports ahead of
    time and fails on one it cannot find — so "load it only if needed" broke
    the build entirely. Importing both costs nothing at runtime, because only
    the chosen one is ever constructed.
  */
  const adapter = usingPostgres
    ? new PrismaPg({ connectionString: url })
    : new PrismaBetterSqlite3({ url });

  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
