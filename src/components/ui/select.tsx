import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/** A dropdown with its label and error message attached, matching Input. */
export function Select({
  id,
  label,
  error,
  hint,
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-800">
        {label}
      </label>

      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(hintId, errorId) || undefined}
          className={cn(
            "h-11 w-full appearance-none rounded-xl border bg-white pl-3.5 pr-10 text-base text-ink-900",
            "transition-colors focus:border-brand-500 focus:outline-none",
            error ? "border-danger-600" : "border-ink-300",
            className,
          )}
          {...props}
        >
          {children}
        </select>

        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-500"
        />
      </div>

      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
