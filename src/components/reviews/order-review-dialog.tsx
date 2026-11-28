"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronLeft, Store } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { commerce } from "@/lib/api";
import type { BuyerOrderDetail } from "@/types/domain";
import { ReviewForm } from "./product-reviews";
import { StarInput } from "./star-input";

type Item = NonNullable<BuyerOrderDetail["orderItems"]>[number];

/**
 * Review a delivered order: each product in it, and the seller. Because it
 * starts from the buyer's own delivered order, every review here is from
 * someone who received the item.
 */
export function OrderReviewDialog({
  open,
  onOpenChange,
  orderId,
  storeId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The 12-digit `order_id`. */
  orderId: string;
  storeId?: number | string | null;
}) {
  const queryClient = useQueryClient();
  const [active, setActive] = React.useState<Item | null>(null);
  const [done, setDone] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    if (!open) setActive(null);
  }, [open]);

  const detail = useQuery({
    queryKey: ["buyer-order", orderId],
    queryFn: () => commerce.buyerOrder(orderId),
    enabled: open,
  });

  // Resolve the product's pid only when the buyer picks it.
  const target = useQuery({
    queryKey: ["resolve-pid", active?.productId],
    queryFn: () => commerce.resolveProductPid(active!, storeId ?? detail.data?.storeId),
    enabled: !!active,
    staleTime: Infinity,
  });

  const order = detail.data;
  const items = order?.orderItems ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={active ? "Review this item" : `Review order #${orderId}`}
        description={active ? active.name : "Your reviews help other buyers choose with confidence."}
        className="max-w-xl"
      >
        {detail.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : detail.isError || !order ? (
          <p className="text-sm text-fg-muted">This order could not be loaded. Try again from My orders.</p>
        ) : active ? (
          <div>
            <button
              type="button"
              onClick={() => setActive(null)}
              className="mb-3 inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg"
            >
              <ChevronLeft className="size-4" /> All items
            </button>
            {target.isPending ? (
              <Skeleton className="h-40 w-full" />
            ) : target.data ? (
              <ReviewForm
                onCancel={() => setActive(null)}
                submit={(rating, message) => commerce.reviewProduct({ product_id: target.data!.pid, rating, message })}
                onDone={() => {
                  setDone((d) => new Set(d).add(active.id));
                  void queryClient.invalidateQueries({ queryKey: ["reviews", target.data!.pid] });
                  setActive(null);
                }}
              />
            ) : (
              <p className="text-sm text-fg-muted">
                This product is no longer listed, so it can&apos;t be reviewed. You can still rate the seller.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <ul className="divide-y divide-(--border-subtle) rounded-lg border border-line">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 p-3">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- product hosts vary
                    <img src={item.image} alt="" className="size-12 shrink-0 rounded-md border border-line bg-white object-contain" />
                  ) : (
                    <span className="size-12 shrink-0 rounded-md bg-surface-sunken" />
                  )}
                  <span className="line-clamp-2 flex-1 text-sm text-fg">{item.name}</span>
                  {done.has(item.id) ? (
                    <span className="inline-flex items-center gap-1 text-sm text-(--color-success)">
                      <CheckCircle2 className="size-4" /> Reviewed
                    </span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setActive(item)}>
                      Review
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <SellerRating order={order} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SellerRating({ order }: { order: BuyerOrderDetail }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = React.useState(0);
  const [remark, setRemark] = React.useState("");
  const rate = useMutation({
    mutationFn: () => commerce.reviewStore({ orderId: order.id, rating, remark: remark.trim() }),
    onSuccess: () => {
      toast.success("Thanks for rating the seller");
      void queryClient.invalidateQueries({ queryKey: ["buyer-order", order.order_id] });
    },
    onError: (e) => toast.error("Could not rate the seller", { description: e instanceof Error ? e.message : undefined }),
  });

  if (order.review || rate.isSuccess) {
    return (
      <p className="inline-flex items-center gap-2 text-sm text-(--color-success)">
        <CheckCircle2 className="size-4" /> You&apos;ve rated {order.store_name ?? "this seller"}
      </p>
    );
  }

  return (
    <form
      className="space-y-3 rounded-lg border border-line p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return toast.error("Choose a star rating for the seller");
        rate.mutate();
      }}
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-fg">
        <Store className="size-4" /> Rate {order.store_name ?? "the seller"}
      </p>
      <StarInput value={rating} onChange={setRating} label="Seller rating" />
      <Field label="Comment" htmlFor="seller-remark" hint="Packaging, communication, delivery speed.">
        <Textarea id="seller-remark" rows={2} maxLength={500} value={remark} onChange={(e) => setRemark(e.target.value)} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={rate.isPending}>
          Rate seller
        </Button>
      </div>
    </form>
  );
}
