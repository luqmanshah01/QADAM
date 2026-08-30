"use client";

import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatPKR } from "@/lib/utils";

/**
 * Add or edit a product.
 *
 * The same form does both. When `product` is given it edits; when it is not,
 * it creates. One form means the two can never drift apart.
 */

type Variant = { id?: string; size: string; colour: string; stock: number; sku: string };

export type ProductFormValues = {
  id?: string;
  slug: string;
  title: string;
  description: string;
  category: "shoes" | "clothes";
  price: number;
  compareAtPrice: number | null;
  costPrice: number;
  sku: string;
  isActive: boolean;
  images: string[];
  variants: Variant[];
};

const EMPTY: ProductFormValues = {
  slug: "",
  title: "",
  description: "",
  category: "shoes",
  price: 0,
  compareAtPrice: null,
  costPrice: 0,
  sku: "",
  isActive: true,
  images: [],
  variants: [{ size: "", colour: "", stock: 0, sku: "" }],
};

/** Turns "Oxford Leather Derby" into "oxford-leather-derby". */
function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function ProductForm({ product }: { product?: ProductFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(product?.id);

  const [values, setValues] = useState<ProductFormValues>(product ?? EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  /** The margin, shown live so a bad price is obvious before saving. */
  const margin = values.price - values.costPrice;
  const marginPercent = values.price > 0 ? Math.round((margin / values.price) * 100) : 0;

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function setVariant(index: number, patch: Partial<Variant>) {
    setValues((current) => ({
      ...current,
      variants: current.variants.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    }));
  }

  async function uploadPhoto(file: File) {
    setUploading(true);
    setTopError(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const payload = await response.json();

      if (!response.ok) {
        setTopError(payload.error ?? "Could not upload that photo.");
        return;
      }

      set("images", [...values.images, payload.data.url]);
    } catch {
      setTopError("Could not reach the server while uploading.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setTopError(null);
    setErrors({});

    try {
      const response = await fetch(
        isEdit ? `/api/admin/products/${product!.id}` : "/api/admin/products",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(values),
        },
      );

      const payload = await response.json();

      if (!response.ok) {
        if (payload.fields) setErrors(payload.fields);
        setTopError(payload.error ?? "Could not save the product.");
        setSaving(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      setTopError("Could not reach the server.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {topError && (
        <div
          role="alert"
          className="rounded-card border border-danger-600 bg-danger-50 p-4 text-sm font-medium text-danger-600"
        >
          {topError}
        </div>
      )}

      {/* Basics */}
      <section className="rounded-card border border-ink-200 p-5">
        <h2 className="text-base font-bold">Basics</h2>

        <div className="mt-4 space-y-4">
          <Input
            id="title"
            label="Product name"
            placeholder="Oxford Leather Derby"
            value={values.title}
            error={errors.title}
            onChange={(e) => {
              const title = e.target.value;
              setValues((current) => ({
                ...current,
                title,
                // Only auto-fill the address while creating, never when editing
                // an existing product — changing it would break shared links.
                slug: isEdit ? current.slug : slugify(title),
              }));
            }}
          />

          <Input
            id="slug"
            label="Web address"
            value={values.slug}
            error={errors.slug}
            onChange={(e) => set("slug", e.target.value)}
            hint={`Customers will see /product/${values.slug || "..."}`}
          />

          <Textarea
            id="description"
            label="Description"
            rows={5}
            value={values.description}
            error={errors.description}
            onChange={(e) => set("description", e.target.value)}
            hint="Say what it is made of and how it fits. Honest detail prevents returns."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="category"
              label="Category"
              value={values.category}
              onChange={(e) => set("category", e.target.value as "shoes" | "clothes")}
            >
              <option value="shoes">Shoes</option>
              <option value="clothes">Clothes</option>
            </Select>

            <Input
              id="sku"
              label="Product code"
              placeholder="QD-SH-007"
              value={values.sku}
              error={errors.sku}
              onChange={(e) => set("sku", e.target.value)}
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl bg-ink-50 p-4">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
              className="mt-0.5 size-4"
            />
            <span className="text-sm">
              <span className="font-medium text-ink-900">Show in the shop</span>
              <span className="mt-0.5 block text-ink-600">
                Untick to hide it from customers without deleting it.
              </span>
            </span>
          </label>
        </div>
      </section>

      {/* Pricing */}
      <section className="rounded-card border border-ink-200 p-5">
        <h2 className="text-base font-bold">Pricing</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            id="price"
            label="Selling price (Rs)"
            type="number"
            inputMode="numeric"
            value={values.price || ""}
            error={errors.price}
            onChange={(e) => set("price", Number(e.target.value) || 0)}
          />
          <Input
            id="compareAtPrice"
            label="Was price (Rs)"
            type="number"
            inputMode="numeric"
            value={values.compareAtPrice ?? ""}
            error={errors.compareAtPrice}
            onChange={(e) => set("compareAtPrice", Number(e.target.value) || null)}
            hint="Optional. Shown crossed out."
          />
          <Input
            id="costPrice"
            label="Your cost (Rs)"
            type="number"
            inputMode="numeric"
            value={values.costPrice || ""}
            error={errors.costPrice}
            onChange={(e) => set("costPrice", Number(e.target.value) || 0)}
            hint="Never shown to customers."
          />
        </div>

        {/*
          Live margin. On Cash on Delivery, one refused parcel can wipe out the
          profit on several good orders — so a thin margin needs to be visible
          before the product goes on sale, not after.
        */}
        {values.price > 0 && values.costPrice > 0 && (
          <div
            className={
              marginPercent < 30
                ? "mt-4 rounded-xl bg-danger-50 p-4 text-sm text-danger-600"
                : "mt-4 rounded-xl bg-success-50 p-4 text-sm text-success-600"
            }
          >
            <span className="font-semibold">
              Margin: {formatPKR(margin)} ({marginPercent}%)
            </span>
            {marginPercent < 30 && (
              <span className="mt-1 block">
                That is thin for Cash on Delivery. One refused parcel costs you delivery both ways
                and can wipe out the profit on several good orders.
              </span>
            )}
          </div>
        )}
      </section>

      {/* Photos */}
      <section className="rounded-card border border-ink-200 p-5">
        <h2 className="text-base font-bold">Photos</h2>
        <p className="mt-1 text-sm text-ink-600">
          The first photo is the one shown on product cards. Every upload is squared and compressed
          automatically.
        </p>

        {errors.images && (
          <p className="mt-2 text-sm font-medium text-danger-600">{errors.images}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {values.images.map((url, index) => (
            <div key={url} className="relative">
              <div className="relative size-24 overflow-hidden rounded-xl bg-ink-50">
                <Image src={url} alt="" fill sizes="96px" className="object-cover" />
              </div>
              {index === 0 && (
                <span className="absolute bottom-1 left-1 rounded bg-ink-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Main
                </span>
              )}
              <button
                type="button"
                onClick={() => set("images", values.images.filter((u) => u !== url))}
                aria-label="Remove photo"
                className="absolute -right-2 -top-2 rounded-full bg-ink-900 p-1 text-white hover:bg-danger-600"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={uploading || values.images.length >= 8}
            className="flex size-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink-300 text-ink-500 hover:border-ink-500 hover:text-ink-700 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <>
                <ImagePlus className="size-5" />
                <span className="text-[11px]">Add photo</span>
              </>
            )}
          </button>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadPhoto(file);
            }}
          />
        </div>
      </section>

      {/* Sizes */}
      <section className="rounded-card border border-ink-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold">Sizes &amp; colours</h2>
            <p className="mt-1 text-sm text-ink-600">
              Each row is one buyable combination with its own stock.
            </p>
          </div>
        </div>

        {errors.variants && (
          <p className="mt-2 text-sm font-medium text-danger-600">{errors.variants}</p>
        )}

        <div className="mt-4 space-y-3">
          {values.variants.map((variant, index) => (
            <div
              key={variant.id ?? `new-${index}`}
              className="grid grid-cols-2 items-end gap-3 rounded-xl bg-ink-50 p-3 sm:grid-cols-[1fr_1fr_1fr_1.4fr_auto]"
            >
              <Input
                id={`size-${index}`}
                label="Size"
                placeholder="42"
                value={variant.size}
                onChange={(e) => setVariant(index, { size: e.target.value })}
              />
              <Input
                id={`colour-${index}`}
                label="Colour"
                placeholder="Black"
                value={variant.colour}
                onChange={(e) => setVariant(index, { colour: e.target.value })}
              />
              <Input
                id={`stock-${index}`}
                label="Stock"
                type="number"
                inputMode="numeric"
                value={variant.stock}
                onChange={(e) => setVariant(index, { stock: Number(e.target.value) || 0 })}
              />
              <Input
                id={`vsku-${index}`}
                label="Code"
                placeholder="QD-SH-007-BLK-42"
                value={variant.sku}
                onChange={(e) => setVariant(index, { sku: e.target.value })}
              />

              <button
                type="button"
                onClick={() =>
                  set("variants", values.variants.filter((_, i) => i !== index))
                }
                disabled={values.variants.length === 1}
                aria-label="Remove this size"
                className="mb-1 rounded-full p-2.5 text-ink-500 hover:bg-white hover:text-danger-600 disabled:opacity-30"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const last = values.variants[values.variants.length - 1];
            set("variants", [
              ...values.variants,
              { size: "", colour: last?.colour ?? "", stock: 0, sku: "" },
            ]);
          }}
          className="mt-4"
        >
          <Plus className="size-4" />
          Add a size
        </Button>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="brand" size="lg" disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          {isEdit ? "Save changes" : "Add product"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => router.push("/admin/products")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
