import { AlertTriangle, ChevronRight, Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminNav } from "@/components/admin/admin-nav";
import { StatusBadge } from "@/components/admin/status-badge";
import { requireAdmin } from "@/lib/auth";
import { formatPhone } from "@/lib/checkout";
import { db } from "@/lib/db";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

const FILTERS = [
  { id: "", label: "All" },
  { id: "pending", label: "New" },
  { id: "confirmed", label: "Confirmed" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

export default async function AdminOrdersPage(props: PageProps<"/admin">) {
  /*
    AUTHORISATION, checked on the server before anything is rendered.
    Not a hidden link, not a disabled button — the page simply does not exist
    for anyone who is not an admin.
  */
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const searchParams = await props.searchParams;
  const status = typeof searchParams.status === "string" ? searchParams.status : "";

  const [orders, counts] = await Promise.all([
    db.order.findMany({
      where: status ? { status } : {},
      include: { items: true },
      orderBy: { placedAt: "desc" },
      take: 100,
    }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);

  const countFor = (id: string) =>
    id === ""
      ? counts.reduce((sum, row) => sum + row._count, 0)
      : (counts.find((row) => row.status === id)?._count ?? 0);

  const needsCalling = counts.find((row) => row.status === "pending")?._count ?? 0;

  return (
    <>
      <AdminHeader email={admin.email} />
      <AdminNav current="orders" />

      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">Orders</h1>
            <p className="mt-1 text-sm text-ink-600">
              {countFor("")} orders in total. Newest first.
            </p>
          </div>
        </div>

        {/*
          The one number that matters each morning. Every unconfirmed Cash on
          Delivery order is a parcel that has not been checked with a human
          yet, and an unchecked parcel is where the refusals come from.
        */}
        {needsCalling > 0 && (
          <div className="mt-6 flex items-start gap-3 rounded-card border border-brand-200 bg-brand-50 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-brand-600" />
            <div>
              <p className="text-sm font-semibold text-ink-900">
                {needsCalling} {needsCalling === 1 ? "order needs" : "orders need"} a confirmation
                call
              </p>
              <p className="mt-0.5 text-sm text-ink-600">
                Call before dispatching. An unconfirmed COD parcel is the one most likely to be
                refused, and you pay both delivery legs when it is.
              </p>
            </div>
          </div>
        )}

        {/* Status filters */}
        <div className="mt-6 flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const active = status === filter.id;
            return (
              <Link
                key={filter.id || "all"}
                href={filter.id ? `/admin?status=${filter.id}` : "/admin"}
                className={
                  active
                    ? "rounded-full bg-ink-900 px-4 py-2 text-sm font-medium text-white"
                    : "rounded-full border border-ink-300 px-4 py-2 text-sm text-ink-700 hover:border-ink-500"
                }
              >
                {filter.label}
                <span className={active ? "ml-1.5 text-white/60" : "ml-1.5 text-ink-400"}>
                  {countFor(filter.id)}
                </span>
              </Link>
            );
          })}
        </div>

        {orders.length === 0 ? (
          <div className="mt-8 rounded-card border border-ink-200 bg-ink-50 px-6 py-16 text-center">
            <Package className="mx-auto size-8 text-ink-400" />
            <p className="mt-3 font-semibold text-ink-900">No orders here</p>
            <p className="mt-1 text-sm text-ink-600">
              {status ? "Nothing with that status yet." : "Orders will appear here as they come in."}
            </p>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-ink-200 border-y border-ink-200">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.orderNumber}`}
                  className="flex items-center gap-4 py-4 transition-colors hover:bg-ink-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink-900">{order.orderNumber}</span>
                      <StatusBadge status={order.status} />
                      {!order.isVerified && order.status === "pending" && (
                        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                          not called yet
                        </span>
                      )}
                    </div>

                    <p className="mt-1 truncate text-sm text-ink-700">
                      {order.customerName} · {formatPhone(order.customerPhone)}
                    </p>
                    <p className="truncate text-xs text-ink-500">
                      {order.city} · {order.items.length}{" "}
                      {order.items.length === 1 ? "item" : "items"} ·{" "}
                      {new Date(order.placedAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-bold text-ink-900">{formatPKR(order.total)}</p>
                    <p className="text-xs text-ink-500">cash</p>
                  </div>

                  <ChevronRight className="size-4 shrink-0 text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
