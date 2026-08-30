import { cn, formatPKR } from "@/lib/utils";

/**
 * Chart pieces for the reports screen, drawn in plain HTML and SVG.
 *
 * Deliberately no chart library: these are two simple forms, and a library
 * would add a large download to a page only the shop owner ever opens.
 *
 * Both charts plot a single series, so neither carries a legend — there is
 * only one colour, and the heading already says what is being plotted. Marks
 * carry the colour; every label uses ordinary text colours, because a gold
 * number on a white background is hard to read.
 */

/** A headline number. Proportional figures — tabular digits look loose big. */
export function StatTile({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "neutral" | "good" | "bad";
}) {
  return (
    <div className="rounded-card border border-ink-200 p-5">
      <p className="text-sm text-ink-600">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold",
          tone === "good" && "text-success-600",
          tone === "bad" && "text-danger-600",
          tone === "neutral" && "text-ink-900",
        )}
      >
        {value}
      </p>
      {note && <p className="mt-1 text-xs leading-relaxed text-ink-500">{note}</p>}
    </div>
  );
}

/**
 * Orders per day.
 *
 * Bars are capped at 24px and rounded only at the top, so they grow from a
 * single baseline. Only the busiest day is labelled — a number on every bar
 * is noise nobody reads.
 */
export function DailyOrdersChart({
  data,
}: {
  data: { date: string; orders: number; revenue: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.orders));
  const height = 160;

  return (
    <div>
      <div
        className="flex items-end gap-[2px] border-b border-ink-200"
        style={{ height }}
        role="img"
        aria-label={`Orders per day for the last ${data.length} days. Busiest day had ${max} orders.`}
      >
        {data.map((day) => {
          const barHeight = day.orders === 0 ? 2 : Math.max(4, (day.orders / max) * (height - 24));
          const isPeak = day.orders === max && max > 0;

          return (
            <div key={day.date} className="group relative flex flex-1 flex-col items-center justify-end">
              {isPeak && (
                <span className="mb-1 text-[10px] font-semibold text-ink-700">{day.orders}</span>
              )}

              <div
                className={cn(
                  "w-full max-w-6 rounded-t",
                  day.orders === 0 ? "bg-ink-200" : "bg-brand-500",
                )}
                style={{ height: barHeight }}
              />

              {/* Hover detail, so every bar is readable without labelling them all. */}
              <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-ink-900 px-2 py-1 text-[11px] text-white group-hover:block">
                {new Date(day.date).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}
                {" · "}
                {day.orders} {day.orders === 1 ? "order" : "orders"}
                {day.revenue > 0 && ` · ${formatPKR(day.revenue)}`}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex justify-between text-xs text-ink-500">
        <span>
          {new Date(data[0]?.date ?? Date.now()).toLocaleDateString("en-PK", {
            day: "numeric",
            month: "short",
          })}
        </span>
        <span>Today</span>
      </div>
    </div>
  );
}

/**
 * The RTO meter.
 *
 * A single ratio against a limit, so a meter rather than a chart. The fill
 * carries the severity and the unfilled track is a lighter step of the same
 * ramp, so the state reads across the whole bar. The threshold marker sits at
 * 25% — roughly where a Pakistani COD shop stops making money.
 */
export function RtoMeter({ rate, settled }: { rate: number | null; settled: number }) {
  if (rate === null) {
    return (
      <div className="rounded-card border border-ink-200 p-5">
        <p className="text-sm text-ink-600">Refused &amp; returned rate</p>
        <p className="mt-1 text-2xl font-bold text-ink-400">—</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-500">
          Needs at least 5 completed orders before this means anything. {settled} so far.
        </p>
      </div>
    );
  }

  const severity = rate >= 25 ? "bad" : rate >= 15 ? "warn" : "good";

  return (
    <div className="rounded-card border border-ink-200 p-5">
      <p className="text-sm text-ink-600">Refused &amp; returned rate</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold",
          severity === "bad" && "text-danger-600",
          severity === "warn" && "text-brand-700",
          severity === "good" && "text-success-600",
        )}
      >
        {rate}%
      </p>

      <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-ink-100">
        <div
          className={cn(
            "h-full rounded-full",
            severity === "bad" && "bg-danger-600",
            severity === "warn" && "bg-brand-500",
            severity === "good" && "bg-success-600",
          )}
          style={{ width: `${Math.min(100, rate)}%` }}
        />
        {/* The line where this stops being survivable. */}
        <div className="absolute inset-y-0 left-1/4 w-px bg-ink-400" aria-hidden />
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink-500">
        {severity === "bad"
          ? "Above 25%. Most COD shops lose money here — call every order before dispatch."
          : severity === "warn"
            ? "Watch this. The line marks 25%, where COD usually stops paying."
            : "Healthy. The line marks 25%, where COD usually stops paying."}
      </p>
    </div>
  );
}

/** Best sellers, magnitude by units — one hue, value at the tip. */
export function TopProducts({
  products,
}: {
  products: { title: string; units: number; revenue: number; profit: number }[];
}) {
  if (products.length === 0) {
    return <p className="text-sm text-ink-500">Nothing delivered yet in this period.</p>;
  }

  const max = Math.max(...products.map((p) => p.units));

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-ink-200 text-left text-xs text-ink-500">
          <th className="pb-2 font-medium">Product</th>
          <th className="pb-2 text-right font-medium tabular-nums">Units</th>
          <th className="pb-2 text-right font-medium tabular-nums">Revenue</th>
          <th className="pb-2 text-right font-medium tabular-nums">Profit</th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <tr key={product.title} className="border-b border-ink-100 last:border-0">
            <td className="py-2.5 pr-3">
              <span className="text-ink-900">{product.title}</span>
              <span className="mt-1 block h-1 max-w-40 rounded-full bg-ink-100">
                <span
                  className="block h-full rounded-full bg-brand-500"
                  style={{ width: `${(product.units / max) * 100}%` }}
                />
              </span>
            </td>
            <td className="py-2.5 text-right tabular-nums text-ink-700">{product.units}</td>
            <td className="py-2.5 text-right tabular-nums text-ink-700">
              {formatPKR(product.revenue)}
            </td>
            <td className="py-2.5 text-right font-medium tabular-nums text-ink-900">
              {formatPKR(product.profit)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
