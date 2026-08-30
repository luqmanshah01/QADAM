import { ChevronLeft, MessageSquare, Phone } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AdminHeader } from "@/components/admin/admin-header";
import { OrderActions } from "@/components/admin/order-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { requireAdmin } from "@/lib/auth";
import { formatPhone } from "@/lib/checkout";
import { db } from "@/lib/db";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order",
  robots: { index: false, follow: false },
};

export default async function AdminOrderPage(props: PageProps<"/admin/orders/[orderNumber]">) {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const { orderNumber } = await props.params;

  const order = await db.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: { items: true },
  });

  if (!order) notFound();

  const placedOn = new Date(order.placedAt).toLocaleString("en-PK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const whatsappText = encodeURIComponent(
    `Assalam o Alaikum ${order.customerName}, this is Qadam confirming your order ${order.orderNumber} for ${formatPKR(order.total)}, cash on delivery. Shall we send it?`,
  );

  return (
    <>
      <AdminHeader email={admin.email} />

      <div className="mx-auto w-full max-w-4xl px-4 py-8">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-ink-900"
        >
          <ChevronLeft className="size-4" />
          All orders
        </Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold">{order.orderNumber}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm text-ink-600">Placed {placedOn}</p>
          </div>

          <div className="text-right">
            <p className="text-2xl font-extrabold">{formatPKR(order.total)}</p>
            <p className="text-xs text-ink-500">to collect in cash</p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Actions */}
          <div className="lg:order-2">
            <OrderActions
              orderNumber={order.orderNumber}
              status={order.status}
              isVerified={order.isVerified}
              courierName={order.courierName}
              trackingNumber={order.trackingNumber}
            />
          </div>

          <div className="space-y-6 lg:order-1">
            {/* Customer */}
            <section className="rounded-card border border-ink-200 p-5">
              <h2 className="text-sm font-bold text-ink-900">Customer</h2>

              <div className="mt-3 space-y-1 text-sm text-ink-700">
                <p className="font-semibold text-ink-900">{order.customerName}</p>
                <p>{order.address}</p>
                {order.landmark && <p className="text-ink-500">Near {order.landmark}</p>}
                <p>{order.city}</p>
                <p className="pt-1 font-medium text-ink-900">
                  {formatPhone(order.customerPhone)}
                </p>
                {order.notes && (
                  <p className="pt-2 text-ink-600">
                    <span className="font-medium">Note:</span> {order.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={`tel:+92${order.customerPhone.slice(1)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-ink-800"
                >
                  <Phone className="size-4" />
                  Call
                </a>
                <a
                  href={`https://wa.me/92${order.customerPhone.slice(1)}?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink-300 px-4 py-2 text-sm font-medium text-ink-800 hover:bg-ink-50"
                >
                  <MessageSquare className="size-4" />
                  WhatsApp
                </a>
              </div>
            </section>

            {/* Items */}
            <section className="rounded-card border border-ink-200 p-5">
              <h2 className="text-sm font-bold text-ink-900">
                {order.items.length} {order.items.length === 1 ? "item" : "items"} to pack
              </h2>

              <ul className="mt-3 space-y-3">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-ink-50">
                      {item.imageAtPurchase && (
                        <Image
                          src={item.imageAtPurchase}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink-900">{item.titleAtPurchase}</p>
                      <p className="text-xs text-ink-500">
                        Size {item.sizeAtPurchase} · {item.colourAtPurchase} · Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-ink-900">
                      {formatPKR(item.priceAtPurchase * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <dl className="mt-4 space-y-2 border-t border-ink-200 pt-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-600">Subtotal</dt>
                  <dd className="text-ink-900">{formatPKR(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-600">Delivery</dt>
                  <dd className="text-ink-900">
                    {order.deliveryCharge === 0 ? "Free" : formatPKR(order.deliveryCharge)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-ink-200 pt-2">
                  <dt className="font-bold text-ink-900">Collect on delivery</dt>
                  <dd className="font-bold text-ink-900">{formatPKR(order.total)}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
