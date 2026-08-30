import { cn } from "@/lib/utils";

type Variant = "primary" | "brand" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  /** Main action on dark-on-light pages: Add to Cart, Place Order. */
  primary: "bg-ink-900 text-white hover:bg-ink-800 active:bg-ink-950",
  /** The gold button. Used sparingly, for the single most important action. */
  brand: "bg-brand-500 text-ink-950 hover:bg-brand-400 active:bg-brand-600",
  /** Secondary action sitting next to a primary one. */
  outline: "border border-ink-300 bg-white text-ink-900 hover:bg-ink-50 active:bg-ink-100",
  /** Lowest emphasis — quiet links and icon buttons. */
  ghost: "text-ink-700 hover:bg-ink-100 hover:text-ink-900",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  /** 44px tall — the minimum comfortable tap target on a phone. */
  md: "h-11 px-6 text-sm",
  lg: "h-13 px-8 text-base",
};

/**
 * Returns just the CSS classes, so a <Link> can be styled to look like a button
 * without us duplicating any of the styling rules above.
 */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}
