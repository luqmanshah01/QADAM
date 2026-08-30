import { ChevronRight, LogOut, Package, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/account/profile-form";
import { SignOutButton } from "@/components/account/sign-out-button";
import { StatusBadge } from "@/components/admin/status-badge";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const session = await getSessionUser();
  if (!session) redirect("/account/login");

  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) redirect("/account/login");

  /*
    Their orders, plus any placed as a guest using the same phone number —
    which is what people expect after finally creating an account.
  */
  const orders = await db.order.findMany({
    where: {
      OR: [{ userId: user.id }, ...(user.phone ? [{ customerPhone: user.phone }] : [])],
    },
    include: { items: true },
    orderBy: { placedAt: "desc" },
    take: 20,
  });

  return (
    <Container className="py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Hello, {user.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-ink-600">{user.email}</p>
        </div>

        <div className="flex gap-2">
          {user.role === "admin" && (
            <Link href="/admin" className={buttonStyles({ variant: "outline" })}>
              <ShieldCheck className="size-4" />
              Admin panel
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>

      <div className="mt-9 grid gap-10 lg:grid-cols-[1fr_360px]">
        {/* Orders */}
        <section>
          <h2 className="text-lg font-bold">Your orders</h2>

          {orders.length === 0 ? (
            <div className="mt-4 rounded-card border border-ink-200 bg-ink-50 px-6 py-12 text-center">
              <Package className="mx-auto size-7 text-ink-400" />
              <p className="mt-3 font-semibold text-ink-900">No orders yet</p>
              <p className="mt-1 text-sm text-ink-600">
                When you order, it will appear here so you can check on it any time.
              </p>
              <Link
                href="/shop"
                className={buttonStyles({ variant: "primary", className: "mt-5" })}
              >
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink-200 border-y border-ink-200">
              {orders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/order/${order.orderNumber}?phone=${encodeURIComponent(order.customerPhone)}&placed=0`}
                    className="flex items-center gap-4 py-4 transition-colors hover:bg-ink-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink-900">{order.orderNumber}</span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {order.items.length} {order.items.length === 1 ? "item" : "items"} ·{" "}
                        {new Date(order.placedAt).toLocaleDateString("en-PK", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    <p className="shrink-0 font-bold text-ink-900">{formatPKR(order.total)}</p>
                    <ChevronRight className="size-4 shrink-0 text-ink-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Saved details */}
        <aside>
          <h2 className="text-lg font-bold">Saved details</h2>
          <p className="mt-1 text-sm text-ink-600">
            Filled in automatically at checkout, so you do not retype them.
          </p>

          <div className="mt-4">
            <ProfileForm
              initial={{
                name: user.name,
                phone: user.phone ?? "",
                address: user.address ?? "",
                city: user.city ?? "",
              }}
            />
          </div>
        </aside>
      </div>
    </Container>
  );
}
