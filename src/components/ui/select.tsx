"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A styled dropdown with the same API as a native `<select>`: pass `<option>`
 * children, `value` and an `onChange` that reads `e.target.value`. Existing
 * call sites need no changes.
 *
 * Radix forbids an empty-string item value, but "" is how this codebase spells
 * "All" / "Choose…", so it is mapped to a sentinel internally.
 */

const EMPTY = "__empty__";
const toInternal = (v: string) => (v === "" ? EMPTY : v);
const toExternal = (v: string) => (v === EMPTY ? "" : v);

interface OptionSpec {
  value: string;
  label: React.ReactNode;
  text: string;
  disabled?: boolean;
  /** `<option hidden>`: shown as the trigger's prompt, never listed. */
  hidden?: boolean;
}

function textOf(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Flattens fragments and arrays and collects every `<option>`. */
function collectOptions(children: React.ReactNode, out: OptionSpec[] = []): OptionSpec[] {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      collectOptions((child.props as { children?: React.ReactNode }).children, out);
      return;
    }
    if (child.type === "option") {
      const p = child.props as {
        value?: string | number;
        children?: React.ReactNode;
        disabled?: boolean;
        hidden?: boolean;
      };
      const text = textOf(p.children);
      out.push({
        value: p.value !== undefined ? String(p.value) : text,
        label: p.children,
        text,
        disabled: p.disabled,
        hidden: p.hidden,
      });
    }
  });
  return out;
}

export interface SelectProps {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  children?: React.ReactNode;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: (event: React.MouseEvent) => void;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    value,
    defaultValue,
    onChange,
    children,
    id,
    name,
    required,
    disabled,
    className,
    onClick,
    "aria-label": ariaLabel,
    "aria-invalid": ariaInvalid,
  },
  ref,
) {
  const options = React.useMemo(() => collectOptions(children), [children]);
  const current = value !== undefined ? String(value) : undefined;
  const selected = options.find((o) => o.value === current);

  return (
    <SelectPrimitive.Root
      value={current !== undefined ? toInternal(current) : undefined}
      defaultValue={defaultValue !== undefined ? toInternal(String(defaultValue)) : undefined}
      onValueChange={(v) => {
        const next = toExternal(v);
        // Callers read `e.target.value`, as they would from a native select.
        const target = { value: next, name } as unknown as HTMLSelectElement;
        onChange?.({ target, currentTarget: target } as React.ChangeEvent<HTMLSelectElement>);
      }}
      name={name}
      required={required}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        onClick={onClick}
        className={cn(
          "inline-flex h-10 w-full items-center justify-between gap-2 rounded-md border border-line-strong bg-surface px-3 text-left text-sm text-fg",
          "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25",
          "data-[state=open]:border-brand-500 data-[state=open]:ring-2 data-[state=open]:ring-brand-500/25",
          "disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-(--color-danger)",
          className,
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", (!selected || selected.value === "") && "text-fg-muted")}>
          {/* Render the label ourselves so a value with no matching option still shows text. */}
          <SelectPrimitive.Value aria-label={selected?.text}>{selected?.label ?? "Select…"}</SelectPrimitive.Value>
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-fg-muted" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          // Portalled content still bubbles React events to the trigger's
          // ancestors; stop it so picking an option never clicks a table row.
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "z-[60] min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-line bg-surface text-sm text-fg shadow-(--shadow-overlay)",
            "max-h-[min(20rem,var(--radix-select-content-available-height))]",
          )}
        >
          <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center text-fg-muted">
            <ChevronUp className="size-4" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="p-1">
            {options.filter((o) => !o.hidden).map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={toInternal(o.value)}
                textValue={o.text}
                disabled={o.disabled}
                className={cn(
                  "relative flex cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-3 outline-none",
                  "data-[highlighted]:bg-surface-sunken data-[state=checked]:font-semibold data-[state=checked]:text-brand-700",
                  "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                )}
              >
                <SelectPrimitive.ItemIndicator className="absolute left-2 inline-flex">
                  <Check className="size-4 text-brand-600" />
                </SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center text-fg-muted">
            <ChevronDown className="size-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});
