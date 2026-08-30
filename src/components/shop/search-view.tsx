"use client";

import { Loader2, Search, SearchX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { site } from "@/lib/site";
import { discountPercent, formatPKR } from "@/lib/utils";

type Result = {
  id: string;
  slug: string;
  title: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  inStock: boolean;
};

export function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";

  const [query, setQuery] = useState(initial);
  const [results, setResults] = useState<Result[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  /*
    Wait 300ms after the last keystroke before asking the server.

    Without it, typing "leather" fires seven searches and the answer to "l"
    can arrive after the answer to "leather" and overwrite it. The cleanup
    cancels the pending timer whenever another key is pressed.
  */
  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }

    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        const payload = await response.json();
        setResults(payload.data?.results ?? []);
        setSearched(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query]);

  /** Keep the address bar in step, so a search can be shared or bookmarked. */
  useEffect(() => {
    const trimmed = query.trim();
    const next = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search";
    window.history.replaceState(null, "", next);
  }, [query]);

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Search</h1>

      <div className="relative mt-5 max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-400" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try leather, hoodie, kurta…"
          aria-label="Search products"
          className="h-13 w-full rounded-full border border-ink-300 bg-white pl-12 pr-12 text-base text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
        />
        {searching && (
          <Loader2 className="absolute right-4 top-1/2 size-5 -translate-y-1/2 animate-spin text-ink-400" />
        )}
      </div>

      {query.trim().length > 0 && query.trim().length < 2 && (
        <p className="mt-4 text-sm text-ink-500">Type at least two letters.</p>
      )}

      {searched && results.length > 0 && (
        <p className="mt-6 text-sm text-ink-600">
          {results.length} {results.length === 1 ? "product" : "products"} for “{query.trim()}”
        </p>
      )}

      {searched && results.length === 0 && (
        <div className="mt-8 rounded-card border border-ink-200 bg-ink-50 px-6 py-14 text-center">
          <SearchX className="mx-auto size-8 text-ink-400" />
          <p className="mt-3 font-semibold text-ink-900">Nothing found for “{query.trim()}”</p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-ink-600">
            Try a shorter word, or browse everything we have. If you are after something specific we
            do not stock yet, message us — we can often source it.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/shop" className={buttonStyles({ variant: "primary" })}>
              Browse all products
            </Link>
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "outline" })}
            >
              Ask on WhatsApp
            </a>
          </div>
        </div>
      )}

      {results.length > 0 && (
        <ul className="mt-4 divide-y divide-ink-200 border-y border-ink-200">
          {results.map((product) => {
            const discount = discountPercent(product.price, product.compareAtPrice ?? undefined);

            return (
              <li key={product.id}>
                <Link
                  href={`/product/${product.slug}`}
                  className="flex items-center gap-4 py-4 transition-colors hover:bg-ink-50"
                >
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-ink-100">
                    {product.images[0] && (
                      <Image
                        src={product.images[0]}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-900">{product.title}</p>
                    <p className="mt-0.5 text-xs capitalize text-ink-500">
                      {product.category}
                      {!product.inStock && (
                        <span className="ml-2 font-semibold text-danger-600">sold out</span>
                      )}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-ink-900">{formatPKR(product.price)}</p>
                    {discount > 0 && (
                      <p className="text-xs font-semibold text-brand-700">{discount}% off</p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
