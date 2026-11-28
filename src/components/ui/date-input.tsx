"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A date field with the app's own calendar instead of the browser's.
 * Value in and out is `YYYY-MM-DD` (or "" for empty), like `<input type="date">`.
 */

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Parses as a local date: `new Date("2026-11-13")` would be UTC midnight. */
function fromIso(iso: string | undefined | null): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
};

/** Six Monday-first weeks covering the month, so the grid never changes height. */
function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  min?: string;
  max?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
  /** Hide the clear button (e.g. when a value must always be set). */
  clearable?: boolean;
}

export function DateInput({
  value,
  onChange,
  id,
  min,
  max,
  required,
  placeholder = "Pick a date",
  className,
  "aria-label": ariaLabel,
  clearable = !required,
}: DateInputProps) {
  const [open, setOpen] = React.useState(false);
  const selected = fromIso(value);
  const minD = fromIso(min);
  const maxD = fromIso(max);
  const today = React.useMemo(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);

  const [focused, setFocused] = React.useState<Date>(selected ?? today);
  React.useEffect(() => {
    if (open) setFocused(selected ?? (maxD && today > maxD ? maxD : today));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only on open
  }, [open]);

  const gridRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const t = requestAnimationFrame(() =>
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toIso(focused)}"]`)?.focus(),
    );
    return () => cancelAnimationFrame(t);
  }, [focused, open]);

  const outOfRange = (d: Date) => (minD !== null && d < minD) || (maxD !== null && d > maxD);
  const pick = (d: Date) => {
    if (outOfRange(d)) return;
    onChange(toIso(d));
    setOpen(false);
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      PageUp: () => addMonths(focused, -1),
      PageDown: () => addMonths(focused, 1),
      Home: () => addDays(focused, -((focused.getDay() + 6) % 7)),
      End: () => addDays(focused, 6 - ((focused.getDay() + 6) % 7)),
    };
    if (moves[e.key]) {
      e.preventDefault();
      setFocused(moves[e.key]());
    }
  };

  const label = selected
    ? selected.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })
    : placeholder;
  const days = monthGrid(focused);
  // The previous month is reachable if its last day is on or after `min`.
  const canPrev = !minD || new Date(focused.getFullYear(), focused.getMonth(), 0) >= minD;
  const canNext = !maxD || new Date(focused.getFullYear(), focused.getMonth() + 1, 1) <= maxD;
  const todayAllowed = !outOfRange(today);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className={cn("relative w-full", className)}>
        <Popover.Trigger asChild>
          <button
            type="button"
            id={id}
            aria-label={ariaLabel ? `${ariaLabel}: ${selected ? label : "not set"}` : undefined}
            aria-haspopup="dialog"
            className={cn(
              "inline-flex h-10 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-left text-sm",
              "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25",
              "data-[state=open]:border-brand-500 data-[state=open]:ring-2 data-[state=open]:ring-brand-500/25",
              clearable && selected && "pr-8",
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-fg-muted" />
            <span className={cn("min-w-0 flex-1 truncate", selected ? "text-fg" : "text-fg-muted")}>{label}</span>
          </button>
        </Popover.Trigger>
        {clearable && selected && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear date"
            className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-fg-muted hover:bg-surface-sunken hover:text-fg"
          >
            <X className="size-3.5" />
          </button>
        )}
        {/* Lets a required date take part in native form validation. */}
        {required && (
          <input
            tabIndex={-1}
            aria-hidden
            required
            value={value}
            onChange={() => {}}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0"
          />
        )}
      </div>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          onClick={(e) => e.stopPropagation()}
          className="z-[60] w-[18.5rem] rounded-xl border border-line bg-surface p-3 text-fg shadow-(--shadow-overlay)"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setFocused(addMonths(focused, -1))}
              disabled={!canPrev}
              aria-label="Previous month"
              className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-surface-sunken disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <p className="text-sm font-semibold" aria-live="polite">
              {MONTHS[focused.getMonth()]} {focused.getFullYear()}
            </p>
            <button
              type="button"
              onClick={() => setFocused(addMonths(focused, 1))}
              disabled={!canNext}
              aria-label="Next month"
              className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-surface-sunken disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div role="grid" ref={gridRef} onKeyDown={onGridKey} aria-label={`${MONTHS[focused.getMonth()]} ${focused.getFullYear()}`}>
            <div role="row" className="mb-1 grid grid-cols-7">
              {WEEKDAYS.map((w) => (
                <span key={w} role="columnheader" className="py-1 text-center text-2xs font-semibold uppercase text-fg-muted">
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5">
              {days.map((d) => {
                const iso = toIso(d);
                const inMonth = d.getMonth() === focused.getMonth();
                const isSelected = selected !== null && iso === toIso(selected);
                const isToday = iso === toIso(today);
                const disabled = outOfRange(d);
                const isFocus = iso === toIso(focused);
                return (
                  <button
                    key={iso}
                    type="button"
                    role="gridcell"
                    data-date={iso}
                    tabIndex={isFocus ? 0 : -1}
                    disabled={disabled}
                    aria-selected={isSelected}
                    aria-current={isToday ? "date" : undefined}
                    aria-label={d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    onClick={() => pick(d)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        pick(d);
                      }
                    }}
                    className={cn(
                      "relative mx-auto grid size-9 place-items-center rounded-full text-sm outline-none transition-colors",
                      "focus-visible:ring-2 focus-visible:ring-brand-500",
                      inMonth ? "text-fg" : "text-fg-muted/60",
                      !isSelected && !disabled && "hover:bg-surface-sunken",
                      isSelected && "bg-brand-500 font-semibold text-white hover:bg-brand-600",
                      !isSelected && isToday && "font-semibold text-brand-600",
                      disabled && "cursor-not-allowed text-fg-muted/30",
                    )}
                  >
                    {d.getDate()}
                    {isToday && !isSelected && (
                      <span className="absolute bottom-1 size-1 rounded-full bg-brand-500" aria-hidden />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
            {clearable ? (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="rounded-md px-2 py-1 text-sm font-medium text-fg-secondary hover:bg-surface-sunken"
              >
                Clear
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={!todayAllowed}
              onClick={() => pick(today)}
              className="rounded-md px-2 py-1 text-sm font-medium text-brand-600 hover:bg-brand-50 disabled:opacity-40"
            >
              Today
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
