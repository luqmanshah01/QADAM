import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { getPolicy, POLICIES } from "@/lib/policies";
import { site } from "@/lib/site";

/** Builds all four policy pages ahead of time. */
export function generateStaticParams() {
  return POLICIES.map((policy) => ({ policy: policy.slug }));
}

export async function generateMetadata(props: PageProps<"/policies/[policy]">): Promise<Metadata> {
  const { policy: slug } = await props.params;
  const policy = getPolicy(slug);

  if (!policy) return { title: "Not found" };
  return { title: policy.title, description: policy.summary };
}

export default async function PolicyPage(props: PageProps<"/policies/[policy]">) {
  const { policy: slug } = await props.params;
  const policy = getPolicy(slug);

  if (!policy) notFound();

  return (
    <Container className="pb-16 pt-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-ink-500">
        <Link href="/" className="hover:text-ink-900">
          Home
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-ink-700">{policy.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
        {/* Sidebar linking the four policies together */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Policies</p>
          <ul className="mt-3 space-y-1">
            {POLICIES.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/policies/${item.slug}`}
                  aria-current={item.slug === policy.slug ? "page" : undefined}
                  className={
                    item.slug === policy.slug
                      ? "block rounded-lg bg-ink-900 px-3 py-2 text-sm font-medium text-white"
                      : "block rounded-lg px-3 py-2 text-sm text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                  }
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <article className="max-w-2xl">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{policy.title}</h1>
          <p className="mt-3 text-base leading-relaxed text-ink-600">{policy.summary}</p>
          <p className="mt-2 text-xs text-ink-500">Last updated {policy.updated}</p>

          <div className="mt-9 space-y-9">
            {policy.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-lg font-bold text-ink-900">{section.heading}</h2>

                <div className="mt-2.5 space-y-3">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="text-sm leading-relaxed text-ink-700">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {section.bullets && (
                  <ul className="mt-3 space-y-2">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex gap-2.5 text-sm leading-relaxed text-ink-700"
                      >
                        <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-12 rounded-card bg-ink-50 p-5">
            <p className="text-sm font-semibold text-ink-900">Something not clear?</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-600">
              Write to{" "}
              <a
                href={`mailto:${site.email}`}
                className="font-medium text-ink-900 underline underline-offset-2"
              >
                {site.email}
              </a>{" "}
              or{" "}
              <a
                href={`https://wa.me/${site.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink-900 underline underline-offset-2"
              >
                message us on WhatsApp
              </a>
              . We would rather explain it than have you guess.
            </p>
          </div>
        </article>
      </div>
    </Container>
  );
}
