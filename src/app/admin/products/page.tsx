import { AlertTriangle, Eye, EyeOff, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminNav } from "@/components/admin/admin-nav";
import { buttonStyles } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const products = await db.product.findMany({
    include: {
      images: { orderBy: { position: "asc" }, take: 1 },
      variants: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const outOfStock = products.filter(
    (p) => p.isActive && p.variants.reduce((sum, v) => sum + v.stock, 0) === 0,
  );

  return (
    <>
      <AdminHeader email={admin.email} />
      <AdminNav current="products" />

      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">Products</h1>
            <p className="mt-1 text-sm text-ink-600">
              {products.length} in the catalogue · {products.filter((p) => p.isActive).length}{" "}
              visible in the shop
            </p>
          </div>

          <Link href="/admin/products/new" className={buttonStyles({ variant: "brand" })}>
            <Plus className="size-4" />
            Add product
          </Link>
        </div>

        {outOfStock.length > 0 && (
          <div className="mt-6 flex items-start gap-3 rounded-card border border-danger-600/30 bg-danger-50 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger-600" />
            <div>
              <p className="text-sm font-semibold text-ink-900">
                {outOfStock.length} {outOfStock.length === 1 ? "product is" : "products are"}{" "}
                completely sold out
              </p>
              <p className="mt-0.5 text-sm text-ink-600">
                {outOfStock.map((p) => p.title).join(", ")} — restock or hide{" "}
                {outOfStock.length === 1 ? "it" : "them"}, because customers can still open the
                page and find nothing to buy.
              </p>
            </div>
          </div>
        )}

        <ul className="mt-6 divide-y divide-ink-200 border-y border-ink-200">
          {products.map((product) => {
            const stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
            const margin = product.price - product.costPrice;
            const marginPercent = Math.round((margin / product.price) * 100);

            return (
              <li key={product.id}>
                <Link
                  href={`/admin/products/${product.id}`}
                  className="flex items-center gap-4 py-4 transition-colors hover:bg-ink-50"
                >
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                    {product.images[0] && (
                      <Image
                        src={product.images[0].url}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink-900">{product.title}</span>
                      {product.isActive ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                          <Eye className="size-3" /> visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink-200 px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                          <EyeOff className="size-3" /> hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {product.sku} · {product.variants.length} sizes · margin {marginPercent}%
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-ink-900">{formatPKR(product.price)}</p>
                    <p
                      className={
                        stock === 0
                          ? "text-xs font-semibold text-danger-600"
                          : stock <= 5
                            ? "text-xs font-semibold text-brand-700"
                            : "text-xs text-ink-500"
                      }
                    >
                      {stock === 0 ? "sold out" : `${stock} in stock`}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
