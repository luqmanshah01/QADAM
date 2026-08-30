"use client";

import { LogOut, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { site } from "@/lib/site";

/** The bar across the top of every admin screen. */
export function AdminHeader({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <header className="border-b border-ink-200 bg-ink-900 text-white">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/admin" className="font-display text-lg font-extrabold">
          {site.name} <span className="font-medium text-white/60">admin</span>
        </Link>

        <div className="flex items-center gap-1">
          <span className="hidden px-2 text-xs text-white/60 sm:inline">{email}</span>

          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Store className="size-4" />
            <span className="hidden sm:inline">View shop</span>
          </Link>

          <button
            type="button"
            onClick={logout}
            disabled={busy}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">{busy ? "Signing out…" : "Sign out"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
