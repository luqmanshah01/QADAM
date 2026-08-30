import { cn } from "@/lib/utils";

type Tone = "neutral" | "sale" | "success" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-700",
  sale: "bg-brand-500 text-ink-950",
  success: "bg-success-50 text-success-600",
  danger: "bg-danger-50 text-danger-600",
};

/** A small pill of text: "25% OFF", "In stock", "Sold out". */
export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
