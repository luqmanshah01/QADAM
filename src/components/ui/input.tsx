import { cn } from "@/lib/utils";

/**
 * A text box with its label and error message attached.
 *
 * The label is joined to the input with `htmlFor`/`id`, so tapping the label
 * focuses the box — and screen readers announce them together. The error is
 * linked with `aria-describedby` so it is read out too, not just seen.
 */
export function Input({
  id,
  label,
  error,
  hint,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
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

      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(hintId, errorId) || undefined}
        className={cn(
          "h-11 w-full rounded-xl border bg-white px-3.5 text-base text-ink-900 placeholder:text-ink-400",
          "transition-colors focus:border-brand-500 focus:outline-none",
          error ? "border-danger-600" : "border-ink-300",
          className,
        )}
        {...props}
      />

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
