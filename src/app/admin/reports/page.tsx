import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminNav } from "@/components/admin/admin-nav";
import {
  DailyOrdersChart,
  RtoMeter,
  StatTile,
  TopProducts,
} from "@/components/admin/report-charts";
import { Container } from "@/components/ui/container";
import { requireAdmin } from "@/lib/auth";
import { getStats } from "@/lib/stats";
import { cn, formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Reports",
  robots: { index: false, follow: false },
};

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

export default async function AdminReportsPage(props: PageProps<"/admin/reports">) {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const searchParams = await props.searchParams;
  const days = Number(searchParams.days) || 30;
  const stats = await getStats(days);

  return (
    <>
      <AdminHeader email={admin.email} />
      <AdminNav current="reports" />

      <Container className="max-w-6xl py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">Reports</h1>
            <p className="mt-1 text-sm text-ink-600">
              Last {stats.days} days · {stats.orders.total} orders placed
            </p>
          </div>

          {/* One filter row, above the figures. */}
          <div className="flex gap-2">
            {RANGES.map((range) => (
              <Link
                key={range.days}
                href={`/admin/reports?days=${range.days}`}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  range.days === stats.days
                    ? "bg-ink-900 text-white"
                    : "border border-ink-300 text-ink-700 hover:border-ink-500",
                )}
              >
                {range.label}
              </Link>
            ))}
          </div>
        </div>

        {/* The one number the page leads with. */}
        <div className="mt-8 rounded-card border border-ink-200 bg-ink-50 p-6">
          <p className="text-sm text-ink-600">Collected from delivered orders</p>
          <p className="mt-1 text-5xl font-extrabold tracking-tight text-ink-900">
            {formatPKR(stats.money.revenue)}
          </p>
          <p className="mt-2 text-sm text-ink-600">
            {stats.orders.delivered} delivered ·{" "}
            <span className="text-ink-500">
              {formatPKR(stats.money.pending)} still out with {stats.orders.open} orders
            </span>
          </p>
        </div>

        {stats.money.itemsWithoutCost > 0 && (
          <div className="mt-4 flex items-start gap-3 rounded-card border border-brand-200 bg-brand-50 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-brand-600" />
            <p className="text-sm leading-relaxed text-ink-700">
              {stats.money.itemsWithoutCost} delivered{" "}
              {stats.money.itemsWithoutCost === 1 ? "item has" : "items have"} no recorded cost
              price, so the profit figures below are understated. Cost is recorded from now on;
              older orders cannot be corrected.
            </p>
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Gross profit"
            value={formatPKR(stats.money.grossProfit)}
            note={`After ${formatPKR(stats.money.cogs)} paid to suppliers`}
            tone={stats.money.grossProfit > 0 ? "good" : "neutral"}
          />
          <StatTile
            label="Lost on refused parcels"
            value={formatPKR(stats.money.wastedDelivery)}
            note={`${stats.orders.lost} refused or returned, delivery paid both ways`}
            tone={stats.money.wastedDelivery > 0 ? "bad" : "neutral"}
          />
          <StatTile
            label="Net after that waste"
            value={formatPKR(stats.money.netAfterWaste)}
            note="Profit minus the cost of failed deliveries"
            tone={stats.money.netAfterWaste > 0 ? "good" : "bad"}
          />
          <StatTile
            label="Average order"
            value={formatPKR(stats.money.averageOrderValue)}
            note="Raising this is the cheapest way to make COD work"
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <RtoMeter rate={stats.rtoRate} settled={stats.settledOrders} />
          <StatTile
            label="Orders with a verified phone"
            value={`${stats.verifiedShare}%`}
            note="Verified numbers get refused far less often"
            tone={stats.verifiedShare >= 50 ? "good" : "neutral"}
          />
        </div>

        <section className="mt-10">
          <h2 className="text-lg font-bold">Orders per day</h2>
          <p className="mt-1 text-sm text-ink-600">Hover a bar for the day&apos;s detail.</p>
          <div className="mt-5">
            <DailyOrdersChart data={stats.daily} />
          </div>
        </section>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
          <section>
            <h2 className="text-lg font-bold">Best sellers</h2>
            <p className="mt-1 text-sm text-ink-600">By units actually delivered, not ordered.</p>
            <div className="mt-4">
              <TopProducts products={stats.topProducts} />
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold">Where orders come from</h2>
            <ul className="mt-4 space-y-2.5">
              {stats.topCities.length === 0 && (
                <li className="text-sm text-ink-500">No orders yet.</li>
              )}
              {stats.topCities.map((row) => (
                <li key={row.city} className="flex items-center justify-between text-sm">
                  <span className="text-ink-700">{row.city}</span>
                  <span className="tabular-nums font-medium text-ink-900">{row.count}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Container>
    </>
  );
}
