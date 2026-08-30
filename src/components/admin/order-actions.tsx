"use client";

import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/**
 * The buttons that move an order along.
 *
 * Every change goes through PATCH /api/admin/orders/[number], which re-checks
 * that the caller is an admin. The server never trusts this screen just
 * because it is the screen an admin uses.
 */

const NEXT_STEP: Record<string, { status: string; label: string } | undefined> = {
  pending: { status: "confirmed", label: "Mark confirmed" },
  confirmed: { status: "shipped", label: "Mark shipped" },
  shipped: { status: "delivered", label: "Mark delivered" },
};

const ALL_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

export function OrderActions({
  orderNumber,
  status,
  isVerified,
  courierName,
  trackingNumber,
}: {
  orderNumber: string;
  status: string;
  isVerified: boolean;
  courierName: string | null;
  trackingNumber: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [courier, setCourier] = useState(courierName ?? "");
  const [tracking, setTracking] = useState(trackingNumber ?? "");

  async function update(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch(`/api/admin/orders/${orderNumber}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status, ...body }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error ?? "Could not update the order.");
        setBusy(false);
        return;
      }

      setSaved(true);
      router.refresh();
      window.setTimeout(() => setSaved(false), 2000);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const next = NEXT_STEP[status];
  const finished = status === "cancelled" || status === "returned" || status === "delivered";

  return (
    <div className="space-y-6">
      {/* The confirmation call — the single most valuable action here */}
      {!isVerified && !finished && (
        <div className="rounded-card border border-brand-200 bg-brand-50 p-4">
          <p className="text-sm font-semibold text-ink-900">Confirmation call</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-600">
            Ring the customer and check they placed this order and still want it. Mark it here once
            they confirm.
          </p>
          <Button
            variant="primary"
            onClick={() => update({ isVerified: true })}
            disabled={busy}
            className="mt-3"
          >
            <Check className="size-4" />
            Customer confirmed on the phone
          </Button>
        </div>
      )}

      {/* Move to the next stage */}
      {next && (
        <div>
          <p className="text-sm font-semibold text-ink-900">Next step</p>
          <Button
            variant="brand"
            size="lg"
            onClick={() => update({ status: next.status })}
            disabled={busy}
            className="mt-2 w-full sm:w-auto"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {next.label}
          </Button>
        </div>
      )}

      {/* Courier details */}
      <div>
        <p className="text-sm font-semibold text-ink-900">Courier</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Input
            id="courier"
            label="Courier name"
            placeholder="TCS, Leopards, PostEx…"
            value={courier}
            onChange={(e) => setCourier(e.target.value)}
          />
          <Input
            id="tracking"
            label="Tracking number"
            placeholder="From the courier's receipt"
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => update({ courierName: courier, trackingNumber: tracking })}
          disabled={busy}
          className="mt-3"
        >
          Save courier details
        </Button>
      </div>

      {/* Change status directly, including cancelling */}
      <div>
        <p className="text-sm font-semibold text-ink-900">Change status</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-500">
          Cancelling or marking returned puts the stock back automatically.
        </p>
        <div className="mt-2 max-w-xs">
          <Select
            id="status"
            label=""
            value={status}
            onChange={(e) => update({ status: e.target.value })}
            disabled={busy}
          >
            {ALL_STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div aria-live="polite" className="min-h-6">
        {saved && (
          <p className={cn("text-sm font-medium text-success-600")}>Saved.</p>
        )}
        {error && <p className="text-sm font-medium text-danger-600">{error}</p>}
      </div>
    </div>
  );
}
