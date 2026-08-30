import Link from "next/link";

import { cn } from "@/lib/utils";

/** The sections of the admin panel. */
const TABS = [
  { id: "orders", label: "Orders", href: "/admin" },
  { id: "products", label: "Products", href: "/admin/products" },
  { id: "reports", label: "Reports", href: "/admin/reports" },
];

export function AdminNav({ current }: { current: "orders" | "products" | "reports" }) {
  return (
    <nav className="border-b border-ink-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl gap-1 px-4">
        {TABS.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={tab.id === current ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors",
              tab.id === current
                ? "border-ink-900 text-ink-900"
                : "border-transparent text-ink-500 hover:text-ink-900",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
