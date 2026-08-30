import { site } from "@/lib/site";
import { formatPKR } from "@/lib/utils";

/**
 * The thin strip above the navbar.
 *
 * In a Cash-on-Delivery store this is not decoration. A first-time visitor
 * arriving from a Facebook ad has one question — "can I pay when it arrives?"
 * — and this answers it before they scroll.
 */
export function AnnouncementBar() {
  return (
    <div className="bg-ink-900 text-white">
      <p className="px-4 py-2 text-center text-xs font-medium tracking-wide sm:text-[13px]">
        Cash on Delivery all over Pakistan · Free delivery over{" "}
        {formatPKR(site.freeDeliveryOver)} · Delivery in {site.deliveryDays}
      </p>
    </div>
  );
}
