import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/ui/container";
import { site } from "@/lib/site";

/*
  Brand logos are drawn by hand below.

  lucide-react v1 removed company logos from the icon set for trademark
  reasons, so Facebook and Instagram are no longer importable from it.
*/

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.8 3.8 0 0 1-1.38-.9 3.8 3.8 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16Zm0 1.98c-3.15 0-3.5.01-4.74.07-1.14.05-1.76.24-2.17.4-.55.21-.94.47-1.35.88-.41.41-.67.8-.88 1.35-.16.41-.35 1.03-.4 2.17-.06 1.24-.07 1.59-.07 4.74s.01 3.5.07 4.74c.05 1.14.24 1.76.4 2.17.21.55.47.94.88 1.35.41.41.8.67 1.35.88.41.16 1.03.35 2.17.4 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c1.14-.05 1.76-.24 2.17-.4.55-.21.94-.47 1.35-.88.41-.41.67-.8.88-1.35.16-.41.35-1.03.4-2.17.06-1.24.07-1.59.07-4.74s-.01-3.5-.07-4.74c-.05-1.14-.24-1.76-.4-2.17a3.6 3.6 0 0 0-.88-1.35 3.6 3.6 0 0 0-1.35-.88c-.41-.16-1.03-.35-2.17-.4-1.24-.06-1.59-.07-4.74-.07Zm0 3.37a5.49 5.49 0 1 1 0 10.98 5.49 5.49 0 0 1 0-10.98Zm0 9.05a3.56 3.56 0 1 0 0-7.12 3.56 3.56 0 0 0 0 7.12Zm6.99-9.27a1.28 1.28 0 1 1-2.57 0 1.28 1.28 0 0 1 2.57 0Z" />
    </svg>
  );
}

/**
 * The site footer.
 *
 * The policy links in the "Help" column are a launch requirement, not a nicety:
 * Meta checks for a visible returns, shipping and privacy policy before it
 * approves an ad account. No policies, no ads, no orders.
 */
export function Footer() {
  const year = 2026;

  return (
    /*
      No top margin here on purpose.

      Pages own their own bottom spacing. A margin on the footer left a white
      stripe between it and any full-width dark section that sits directly
      above it, which looked like a rendering fault.
    */
    <footer className="border-t border-ink-200 bg-ink-50">
      <Container className="py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <p className="font-display text-xl font-extrabold text-ink-900">{site.name}</p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-600">{site.tagline}.</p>

            <div className="mt-4 flex gap-2">
              <a
                href={site.social.facebook}
                aria-label="Facebook"
                className="rounded-full border border-ink-200 bg-white p-2 text-ink-600 hover:text-ink-900"
              >
                <FacebookIcon className="size-4" />
              </a>
              <a
                href={site.social.instagram}
                aria-label="Instagram"
                className="rounded-full border border-ink-200 bg-white p-2 text-ink-600 hover:text-ink-900"
              >
                <InstagramIcon className="size-4" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-ink-900">Shop</h4>
            <ul className="mt-3 space-y-2">
              {site.footerShop.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-sm text-ink-600 hover:text-ink-900">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-ink-900">Help</h4>
            <ul className="mt-3 space-y-2">
              {site.footerHelp.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-sm text-ink-600 hover:text-ink-900">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-ink-900">Contact</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-600">
              <li>
                <a
                  href={`mailto:${site.email}`}
                  className="flex items-center gap-2 hover:text-ink-900"
                >
                  <Mail className="size-4 shrink-0" />
                  {site.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${site.whatsapp}`}
                  className="flex items-center gap-2 hover:text-ink-900"
                >
                  <Phone className="size-4 shrink-0" />
                  {site.phoneDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" />
                {site.addressLine}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-ink-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-500">
            © {year} {site.name}. All rights reserved.
          </p>
          <p className="text-xs font-medium text-ink-600">
            Cash on Delivery available nationwide
          </p>
        </div>
      </Container>
    </footer>
  );
}
