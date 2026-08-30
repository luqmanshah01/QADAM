import { ChevronLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminNav } from "@/components/admin/admin-nav";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Edit product",
  robots: { index: false, follow: false },
};

export default async function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const { id } = await props.params;

  const product = await db.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ colour: "asc" }, { size: "asc" }] },
      _count: { select: { orderItems: true } },
    },
  });

  if (!product) notFound();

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

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">{product.title}</h1>
            <p className="mt-1 text-sm text-ink-600">
              Ordered {product._count.orderItems}{" "}
              {product._count.orderItems === 1 ? "time" : "times"}
            </p>
          </div>

          <Link
            href={`/product/${product.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-ink-300 px-4 py-2 text-sm font-medium text-ink-800 hover:bg-ink-50"
          >
            <ExternalLink className="size-4" />
            View in shop
          </Link>
        </div>

        <div className="mt-8">
          <ProductForm
            product={{
              id: product.id,
              slug: product.slug,
              title: product.title,
              description: product.description,
              category: product.category as "shoes" | "clothes",
              price: product.price,
              compareAtPrice: product.compareAtPrice,
              costPrice: product.costPrice,
              sku: product.sku,
              isActive: product.isActive,
              images: product.images.map((image) => image.url),
              variants: product.variants.map((v) => ({
                id: v.id,
                size: v.size,
                colour: v.colour,
                stock: v.stock,
                sku: v.sku,
              })),
            }}
          />
        </div>

        <div className="mt-12 rounded-card border border-danger-600/30 bg-danger-50 p-5">
          <h2 className="text-sm font-bold text-ink-900">Delete this product</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-600">
            {product._count.orderItems > 0
              ? "This product has been ordered before, so it cannot be deleted outright — past orders still refer to it. Deleting will hide it from the shop instead."
              : "This product has never been ordered, so it will be removed completely. This cannot be undone."}
          </p>
          <DeleteProductButton id={product.id} hasOrders={product._count.orderItems > 0} />
        </div>
      </div>
    </>
  );
}
