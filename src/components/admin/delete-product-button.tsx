"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Deleting needs two clicks on purpose.
 *
 * The first click asks; the second does it. A single mis-tap on a phone should
 * not be able to remove a product.
 */
export function DeleteProductButton({ id, hasOrders }: { id: string; hasOrders: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error ?? "Could not delete that product.");
        setBusy(false);
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Could not reach the server.");
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => setConfirming(true)}
        className="mt-4 border-danger-600 text-danger-600 hover:bg-danger-50"
      >
        <Trash2 className="size-4" />
        {hasOrders ? "Hide from shop" : "Delete product"}
      </Button>
    );
  }

  return (
    <div className="mt-4">
      <p className="text-sm font-semibold text-danger-600">
        {hasOrders ? "Hide this product from the shop?" : "Delete this permanently?"}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="primary"
          onClick={remove}
          disabled={busy}
          className="bg-danger-600 hover:bg-danger-600/90"
        >
          {busy ? "Working…" : hasOrders ? "Yes, hide it" : "Yes, delete it"}
        </Button>
        <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
          Cancel
        </Button>
      </div>

      {error && <p className="mt-2 text-sm font-medium text-danger-600">{error}</p>}
    </div>
  );
}
