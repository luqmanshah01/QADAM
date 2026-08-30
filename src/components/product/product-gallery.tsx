"use client";

import Image from "next/image";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * The product image gallery: one large image, with thumbnails to switch it.
 *
 * A client component because it has to remember which image is showing.
 */
export function ProductGallery({
  images,
  title,
  discount,
  soldOut,
}: {
  images: string[];
  title: string;
  discount: number;
  soldOut: boolean;
}) {
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="relative overflow-hidden rounded-card bg-ink-50">
        <div className="relative aspect-square">
          <Image
            src={images[active]}
            alt={`${title} — image ${active + 1} of ${images.length}`}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="absolute left-4 top-4 flex flex-col items-start gap-2">
          {discount > 0 && !soldOut && <Badge tone="sale">{discount}% OFF</Badge>}
        </div>

        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Badge className="bg-ink-900 text-white">Sold out</Badge>
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl bg-ink-50 transition",
                i === active
                  ? "ring-2 ring-ink-900 ring-offset-2"
                  : "opacity-70 hover:opacity-100",
              )}
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="(min-width: 1024px) 12vw, 25vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
