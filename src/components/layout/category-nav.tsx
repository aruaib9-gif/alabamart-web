"use client";

import * as React from "react";
import Link from "next/link";
import * as Popover from "@radix-ui/react-popover";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, LayoutGrid, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/domain";

/**
 * The strip under the header. Thirteen line names across it repeated the
 * flyout's own first column and crowded the page, so the strip is just the
 * one way in: everything lives behind "All categories".
 */
export function CategoryNav({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <nav className="border-t border-line bg-surface" aria-label="Product categories">
      <div className="container-page py-1.5">
        <AllCategoriesMenu categories={categories} />
      </div>
    </nav>
  );
}

/**
 * The "All categories" flyout: every line on the left, the selected line's
 * sub-categories on the right. Pointer users get a preview on hover, keyboard
 * and touch users select with a click — and on a phone, where the two panes
 * will not sit side by side, picking a line drills into it with a way back.
 */
function AllCategoriesMenu({ categories }: { categories: Category[] }) {
  const [open, setOpen] = React.useState(false);
  const [previewId, setPreviewId] = React.useState<string | null>(null);
  /* Hover and focus only preview a line. The phone's drill-down follows a
     deliberate tap, so the panel that opens is the list of lines — not
     whichever line the panel's opening focus happened to land on. */
  const [drilled, setDrilled] = React.useState(false);

  // Desktop always shows a pane; the first line stands in until one is picked.
  const shown = categories.find((c) => c.id === previewId) ?? categories[0];

  function reset() {
    setPreviewId(null);
    setDrilled(false);
  }

  function close() {
    setOpen(false);
    reset();
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold text-fg hover:bg-surface-sunken data-[state=open]:bg-surface-sunken"
        >
          <Menu className="size-4" />
          All categories
          <ChevronDown
            className={cn("size-3.5 opacity-60 transition-transform duration-200", open && "rotate-180")}
            aria-hidden
          />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 w-[min(56rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-(--shadow-overlay)"
        >
          <div className="grid sm:grid-cols-[14rem_1fr]">
            {/* Lines */}
            <ul
              className={cn(
                "scrollbar-thin max-h-[70vh] overflow-y-auto p-1.5 sm:block sm:max-h-[32rem] sm:border-r sm:border-line",
                drilled ? "hidden" : "block",
              )}
            >
              {categories.map((c) => {
                const selected = shown?.id === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewId(c.id);
                        setDrilled(true);
                      }}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") setPreviewId(c.id);
                      }}
                      onFocus={() => setPreviewId(c.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors",
                        selected
                          ? "bg-brand-50 font-semibold text-brand-700"
                          : "text-fg-secondary hover:bg-surface-sunken hover:text-fg",
                      )}
                    >
                      <span className="truncate">{c.name}</span>
                      <ChevronRight className="size-4 shrink-0 opacity-60" aria-hidden />
                    </button>
                  </li>
                );
              })}
              <li className="mt-1 border-t border-line pt-1">
                <Link
                  href="/categories"
                  onClick={close}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-brand-600 hover:bg-surface-sunken"
                >
                  <LayoutGrid className="size-4" aria-hidden />
                  Browse every category
                </Link>
              </li>
            </ul>

            {/* The selected line's sub-categories */}
            {shown && (
              <div
                className={cn(
                  "scrollbar-thin max-h-[70vh] overflow-y-auto p-3 sm:block sm:max-h-[32rem] sm:p-4",
                  drilled ? "block" : "hidden",
                )}
              >
                <div className="mb-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrilled(false)}
                    aria-label="Back to all lines"
                    className="-ml-1 grid size-7 shrink-0 place-items-center rounded-md text-fg-secondary hover:bg-surface-sunken sm:hidden"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                  <h3 className="min-w-0 flex-1 truncate text-sm font-bold text-fg">
                    {shown.name}
                  </h3>
                  <Link
                    href={`/category/${shown.slug}`}
                    onClick={close}
                    className="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"
                  >
                    Shop all
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>

                {shown.sub_categories.length > 0 ? (
                  <ul className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
                    {shown.sub_categories.map((sub) => (
                      <li key={sub._id}>
                        <Link
                          href={`/category/${sub.slug}`}
                          onClick={close}
                          className="line-clamp-2 rounded-md px-2 py-1.5 text-sm text-fg-secondary hover:bg-surface-sunken hover:text-brand-600"
                        >
                          {sub.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 py-1.5 text-sm text-fg-muted">
                    Nothing listed under this line yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
