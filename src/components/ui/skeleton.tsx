import { cn } from "@/lib/utils";

/**
 * A grey pulsing block shown while real content is still loading.
 *
 * It matters more than it looks: a shape that is already the right size stops
 * the page jumping around when the real content arrives.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-ink-100", className)} />;
}
