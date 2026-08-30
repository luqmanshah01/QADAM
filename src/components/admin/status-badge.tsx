import { cn } from "@/lib/utils";

/** Colour-codes an order status so a list can be scanned at a glance. */
const STYLES: Record<string, string> = {
  pending: "bg-brand-100 text-brand-800",
  confirmed: "bg-ink-900 text-white",
  shipped: "bg-ink-200 text-ink-800",
  delivered: "bg-success-50 text-success-600",
  cancelled: "bg-danger-50 text-danger-600",
  returned: "bg-danger-50 text-danger-600",
};

const LABELS: Record<string, string> = {
  pending: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        STYLES[status] ?? "bg-ink-100 text-ink-700",
        className,
      )}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
