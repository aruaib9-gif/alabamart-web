import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg",
        "placeholder:text-fg-muted",
        "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25",
        "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60",
        invalid && "border-(--color-danger) focus:border-(--color-danger) focus:ring-(--color-danger)/20",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(({ className, invalid, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={invalid || undefined}
    className={cn(
      "w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg",
      "placeholder:text-fg-muted",
      "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25",
      invalid && "border-(--color-danger)",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

/** Styled dropdown with a native-select API; see ./select. */
export { Select } from "./select";
export type { SelectProps } from "./select";

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("mb-1.5 block text-sm font-medium text-fg", className)} {...props}>
      {children}
      {required && <span className="ml-0.5 text-(--color-danger)">*</span>}
    </label>
  );
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1 text-xs text-(--color-danger)">{children}</p>;
}

export function Field({
  label,
  required,
  error,
  hint,
  htmlFor,
  children,
}: {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      {label && (
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-fg-muted">{hint}</p>}
      <FieldError>{error}</FieldError>
    </div>
  );
}
