import { SearchX } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { site } from "@/lib/site";

/**
 * The 404 page.
 *
 * A dead link is a lost customer unless you give them somewhere to go, so this
 * offers the shop rather than an apology. It also runs for any product URL that
 * no longer exists — including ones people have already shared.
 */
export default function NotFound() {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-ink-100">
          <SearchX className="size-7 text-ink-500" />
        </div>

        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-brand-600">
          Error 404
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">We cannot find that page</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          The link may be old, or the product may have sold out and been removed. Everything we
          currently have in stock is one tap away.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/shop" className={buttonStyles({ variant: "primary", size: "lg" })}>
            Browse all products
          </Link>
          <Link href="/" className={buttonStyles({ variant: "outline", size: "lg" })}>
            Go to homepage
          </Link>
        </div>

        <p className="mt-8 text-sm text-ink-600">
          Looking for something specific?{" "}
          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-ink-900 underline underline-offset-2"
          >
            Ask us on WhatsApp
          </a>
        </p>
      </div>
    </Container>
  );
}
