"use client";

import { Ruler, X } from "lucide-react";
import { useEffect, useState } from "react";

import { sizeChartFor } from "@/lib/size-guide";
import type { Category } from "@/lib/types";

/**
 * The "Size guide" link and the panel it opens.
 *
 * Closing on Escape and locking the background from scrolling are not polish —
 * a modal that traps a phone user is worse than no modal at all.
 */
export function SizeGuideDialog({ category }: { category: Category }) {
  const [open, setOpen] = useState(false);
  const chart = sizeChartFor(category);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 underline underline-offset-2 hover:text-ink-900"
      >
        <Ruler className="size-4" />
        Size guide
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={chart.title}
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
        >
          <button
            type="button"
            aria-label="Close size guide"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink-950/50"
          />

          <div className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-bold">{chart.title}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="-mr-2 -mt-1 rounded-full p-2 text-ink-600 hover:bg-ink-100"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-200 text-left">
                    {chart.columns.map((col) => (
                      <th key={col} className="pb-2 pr-4 font-semibold text-ink-900">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((row) => (
                    <tr key={row.label} className="border-b border-ink-100 last:border-0">
                      {row.values.map((value, i) => (
                        <td
                          key={`${row.label}-${chart.columns[i]}`}
                          className={
                            i === 0 ? "py-2.5 pr-4 font-semibold" : "py-2.5 pr-4 text-ink-600"
                          }
                        >
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 rounded-xl bg-ink-50 p-4">
              <p className="text-sm font-semibold text-ink-900">How to measure</p>
              <ul className="mt-2 space-y-1.5">
                {chart.howTo.map((tip) => (
                  <li key={tip} className="flex gap-2 text-sm leading-relaxed text-ink-600">
                    <span aria-hidden className="text-brand-600">
                      •
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
