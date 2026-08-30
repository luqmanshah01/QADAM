import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminNav } from "@/components/admin/admin-nav";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Add product",
  robots: { index: false, follow: false },
};

export default async function NewProductPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <>
      <AdminHeader email={admin.email} />
      <AdminNav current="products" />

      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-ink-900"
        >
          <ChevronLeft className="size-4" />
          All products
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold">Add a product</h1>
        <p className="mt-1 text-sm text-ink-600">
          It appears in the shop as soon as you save, unless you untick “Show in the shop”.
        </p>

        <div className="mt-8">
          <ProductForm />
        </div>
      </div>
    </>
  );
}
