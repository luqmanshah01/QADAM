import { cn } from "@/lib/utils";

/**
 * Keeps content from touching the edges of the screen and stops it stretching
 * too wide on a desktop monitor.
 *
 * Every section on every page sits inside one of these, so the left and right
 * edges of the whole site line up perfectly.
 */
export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}
