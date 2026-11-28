"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const sideClasses = {
  left: "inset-y-0 left-0 h-full w-[85vw] max-w-sm data-[state=closed]:-translate-x-full",
  right: "inset-y-0 right-0 h-full w-[85vw] max-w-sm data-[state=closed]:translate-x-full",
  bottom: "inset-x-0 bottom-0 max-h-[85vh] w-full rounded-t-xl data-[state=closed]:translate-y-full",
} as const;

export function SheetContent({
  side = "right",
  className,
  title,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  side?: keyof typeof sideClasses;
  title: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink-950/50 data-[state=closed]:opacity-0 data-[state=open]:opacity-100 transition-opacity" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col bg-surface shadow-(--shadow-overlay) transition-transform duration-300 ease-(--ease-out-soft)",
          sideClasses[side],
          className,
        )}
        {...props}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <DialogPrimitive.Title className="text-sm font-semibold text-fg">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            className="rounded-md p-1 text-fg-muted hover:bg-surface-sunken hover:text-fg"
            aria-label="Close"
          >
            <X className="size-4" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
