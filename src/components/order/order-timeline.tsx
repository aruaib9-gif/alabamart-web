import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

const ORDER = STEPS.map((s) => s.key);

export function OrderTimeline({ status }: { status: string }) {
  const key = String(status).toLowerCase().replace(/[\s-]+/g, "_");

  // Cancelled and returned orders never reach the happy path; show a notice.
  if (key === "cancelled" || key === "returned" || key === "refunded") {
    return (
      <div className="rounded-lg border border-(--color-danger)/30 bg-(--color-danger-soft) px-4 py-3 text-sm font-medium text-(--color-danger)">
        This order was {key}.
      </div>
    );
  }

  const currentIndex = Math.max(0, ORDER.indexOf(key));

  return (
    <ol className="flex items-start">
      {STEPS.map((step, i) => {
        const done = i <= currentIndex;
        const last = i === STEPS.length - 1;
        return (
          <li key={step.key} className={cn("relative flex-1", last && "flex-none")}>
            <div className="flex items-center">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border-2 text-2xs font-bold",
                  done
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line-strong bg-surface text-fg-muted",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              {!last && (
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    i < currentIndex ? "bg-brand-500" : "bg-line-strong",
                  )}
                />
              )}
            </div>
            <span
              className={cn(
                "mt-2 block pr-2 text-2xs sm:text-xs",
                done ? "font-semibold text-fg" : "text-fg-muted",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
