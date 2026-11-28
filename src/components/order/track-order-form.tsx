"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { OrderTimeline } from "./order-timeline";
import { OrderStatusBadge } from "./order-status-badge";
import { commerce } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";

export function TrackOrderForm() {
  const searchParams = useSearchParams();
  const [reference, setReference] = React.useState(searchParams.get("ref") ?? "");

  const track = useMutation({
    mutationFn: (ref: string) => commerce.trackOrder(ref),
  });

  // Follow a link that already carries a reference without a second click.
  const prefilled = searchParams.get("ref");
  React.useEffect(() => {
    if (prefilled) track.mutate(prefilled);
    // Run once for the initial reference only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefilled]);

  return (
    <div className="mt-6 space-y-5">
      <Card>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (reference.trim()) track.mutate(reference.trim());
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Field label="Order reference" htmlFor="reference">
                <Input
                  id="reference"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. ALB-2026-004912"
                  invalid={track.isError}
                />
              </Field>
            </div>
            <Button type="submit" size="md" loading={track.isPending} className="sm:mb-0">
              <Search className="size-4" /> Track
            </Button>
          </form>

          {track.isError && (
            <p className="mt-3 text-sm text-(--color-danger)">
              {track.error instanceof Error
                ? track.error.message
                : "We could not find that order."}
            </p>
          )}
        </CardContent>
      </Card>

      {track.data && (
        <Card>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-fg-muted">Order</p>
                <p className="text-base font-bold text-fg">
                  {track.data.reference ?? track.data.order_id ?? track.data.id}
                </p>
              </div>
              <OrderStatusBadge status={String(track.data.status)} />
            </div>

            <OrderTimeline status={String(track.data.status)} />

            <hr className="border-line" />

            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-fg-muted">Placed on</dt>
                <dd className="font-semibold text-fg">{formatDate(track.data.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-fg-muted">Items</dt>
                <dd className="font-semibold text-fg">
                  {(track.data.items ?? track.data.orderItems ?? []).length || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-fg-muted">Total</dt>
                <dd className="font-semibold text-fg">{formatPrice(track.data.total_amount)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
