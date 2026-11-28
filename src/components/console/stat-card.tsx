import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  change,
  hint,
  loading,
  error,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Percentage change against the previous period. */
  change?: number | null;
  hint?: string;
  loading?: boolean;
  /**
   * The figure could not be loaded. Renders a dash rather than a zero — a
   * fabricated "0" reads as a real number and is worse than no answer.
   */
  error?: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-fg-muted">
            {label}
          </p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-24" />
          ) : error ? (
            <p className="mt-1 text-2xl font-bold tracking-tight text-fg-muted" title="Could not load">
              —
            </p>
          ) : (
            <p className="mt-1 text-2xl font-bold tracking-tight text-fg">{value}</p>
          )}
          {error && !loading && (
            <p className="mt-1 text-xs text-(--color-danger)">Could not load</p>
          )}
          {change !== undefined && change !== null && !loading && !error && (
            <p
              className={cn(
                "mt-1 inline-flex items-center gap-0.5 text-xs font-medium",
                change >= 0 ? "text-(--color-success)" : "text-(--color-danger)",
              )}
            >
              {change >= 0 ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}
              {Math.abs(change)}% vs last month
            </p>
          )}
          {hint && !loading && !error && <p className="mt-1 text-xs text-fg-muted">{hint}</p>}
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="size-5" />
        </span>
      </div>
    </Card>
  );
}
