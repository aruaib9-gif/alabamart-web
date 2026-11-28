"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, MessageSquareText, PenLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/input";
import { Rating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { account, commerce } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import type { ProductReview } from "@/types/domain";
import { RATING_WORDS, StarInput } from "./star-input";

const PAGE = 8;
const DELIVERED = new Set(["delivered", "completed"]);

function stars(r: ProductReview) {
  return Math.max(0, Math.min(5, Math.round(Number(r.rating) || 0)));
}

/** True only when the backend ties this review to a purchase. */
function isVerified(r: ProductReview) {
  return Boolean(r.verified_purchase || r.is_verified || r.orderId || r.order_id);
}

type Sort = "newest" | "highest" | "lowest";

/**
 * Real reviews for one product. Nothing here is generated: an empty product
 * says so and explains how reviews arrive.
 */
export function ProductReviews({
  pid,
  productId,
  storeId,
  averageRating,
  totalReviews,
}: {
  pid: string;
  /** Numeric `_id`, which is what order lines carry. */
  productId: number | string;
  storeId?: number | string | null;
  averageRating: number;
  totalReviews: number;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, hydrated, user } = useAuth();
  // The login payload carries the account id in `_id`; `id` is null.
  const viewerId = (user as { _id?: number | string } | null)?._id ?? user?.id ?? null;
  const isMine = React.useCallback(
    (r: ProductReview) =>
      Boolean(r.isUserReview) ||
      (viewerId !== null && r.user_id !== undefined && r.user_id !== null && String(r.user_id) === String(viewerId)),
    [viewerId],
  );
  const [sort, setSort] = React.useState<Sort>("newest");
  const [starFilter, setStarFilter] = React.useState(0);
  const [visible, setVisible] = React.useState(PAGE);
  const [writeOpen, setWriteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<ProductReview | null>(null);

  const reviews = useInfiniteQuery({
    queryKey: ["reviews", pid, { auth: isAuthenticated }],
    queryFn: ({ pageParam }) => commerce.productReviews(pid, { page: pageParam, take: 50 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNextPage ? last.page + 1 : undefined),
    enabled: hydrated,
  });

  const loaded = React.useMemo(() => reviews.data?.pages.flatMap((p) => p.items) ?? [], [reviews.data]);
  const serverTotal = reviews.data?.pages[0]?.totalItems ?? totalReviews;
  const allLoaded = loaded.length >= serverTotal;
  const mine = loaded.find(isMine);

  // The aggregate comes from the product; fall back to the loaded set if the
  // product payload lags behind a fresh review.
  const average =
    averageRating > 0
      ? averageRating
      : loaded.length
        ? loaded.reduce((s, r) => s + stars(r), 0) / loaded.length
        : 0;
  const count = Math.max(totalReviews, serverTotal);

  const distribution = React.useMemo(() => {
    const d = [0, 0, 0, 0, 0, 0];
    for (const r of loaded) d[stars(r)] += 1;
    return d;
  }, [loaded]);

  const shown = React.useMemo(() => {
    const rows = starFilter ? loaded.filter((r) => stars(r) === starFilter) : [...loaded];
    if (sort === "highest") rows.sort((a, b) => stars(b) - stars(a));
    else if (sort === "lowest") rows.sort((a, b) => stars(a) - stars(b));
    else rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return rows;
  }, [loaded, sort, starFilter]);

  React.useEffect(() => setVisible(PAGE), [sort, starFilter]);

  const remove = useMutation({
    mutationFn: (id: string) => commerce.deleteReview(id),
    onSuccess: () => {
      toast.success("Your review was deleted");
      setDeleting(null);
      void queryClient.invalidateQueries({ queryKey: ["reviews", pid] });
      router.refresh();
    },
    onError: (e) => toast.error("Could not delete your review", { description: e instanceof Error ? e.message : undefined }),
  });

  const onWritten = () => {
    void queryClient.invalidateQueries({ queryKey: ["reviews", pid] });
    router.refresh();
  };

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 rounded-lg border border-line bg-surface p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-title" className="text-base font-bold text-fg">
          Customer reviews
        </h2>
        {hydrated && !mine && (
          isAuthenticated ? (
            <Button variant="outline" size="sm" onClick={() => setWriteOpen(true)}>
              <PenLine className="size-4" /> Write a review
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? `${window.location.pathname}#reviews` : "/")}`}>
                <PenLine className="size-4" /> Sign in to review
              </Link>
            </Button>
          )
        )}
      </div>

      {reviews.isPending || !hydrated ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : reviews.isError ? (
        <p className="text-sm text-fg-muted">Reviews could not be loaded right now.</p>
      ) : count === 0 && loaded.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <MessageSquareText className="size-8 text-fg-muted" />
          <p className="font-semibold text-fg">No reviews yet</p>
          <p className="max-w-sm text-sm text-fg-muted">
            Reviews come from buyers after their order is delivered. If you buy this item, you&apos;ll be
            asked to rate it once it arrives.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
          {/* Summary */}
          <div>
            <p className="text-4xl font-bold tracking-tight text-fg">{average.toFixed(1)}</p>
            <Rating value={average} size="md" />
            <p className="mt-1 text-sm text-fg-muted">
              {formatNumber(count)} review{count === 1 ? "" : "s"}
            </p>
            <ul className="mt-4 space-y-1.5" aria-label="Rating breakdown">
              {[5, 4, 3, 2, 1].map((n) => {
                const k = distribution[n];
                const pct = loaded.length ? (k / loaded.length) * 100 : 0;
                const active = starFilter === n;
                return (
                  <li key={n}>
                    <button
                      type="button"
                      disabled={k === 0}
                      onClick={() => setStarFilter(active ? 0 : n)}
                      aria-pressed={active}
                      className={cn(
                        "flex w-full items-center gap-2 rounded px-1 py-0.5 text-xs disabled:opacity-50",
                        active ? "bg-brand-50 text-brand-700" : "text-fg-secondary enabled:hover:bg-surface-sunken",
                      )}
                    >
                      <span className="w-10 text-left">{n} star</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                        <span className="block h-full rounded-full bg-[#f5a623]" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-6 text-right">{k}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!allLoaded && (
              <p className="mt-2 text-2xs text-fg-muted">Breakdown of the {loaded.length} most recent reviews.</p>
            )}
          </div>

          {/* List */}
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-fg-muted">
                {starFilter ? (
                  <>
                    Showing {shown.length} {starFilter}-star review{shown.length === 1 ? "" : "s"} ·{" "}
                    <button type="button" className="text-brand-600 hover:underline" onClick={() => setStarFilter(0)}>
                      Show all
                    </button>
                  </>
                ) : (
                  `${formatNumber(loaded.length)} of ${formatNumber(count)}`
                )}
              </p>
              <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 w-40 text-sm" aria-label="Sort reviews">
                <option value="newest">Newest first</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
              </Select>
            </div>

            <ul className="divide-y divide-(--border-subtle)">
              {shown.slice(0, visible).map((r) => (
                <li key={r._id} className="py-4 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Rating value={stars(r)} size="sm" />
                        <span className="text-sm font-semibold text-fg">{RATING_WORDS[stars(r)]}</span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-fg-muted">
                        <span className="font-medium text-fg-secondary">{isMine(r) ? "You" : r.userName || "Buyer"}</span>
                        <span>{formatDate(r.createdAt)}</span>
                        {isVerified(r) && (
                          <span className="inline-flex items-center gap-1 text-(--color-success)">
                            <BadgeCheck className="size-3.5" /> Verified purchase
                          </span>
                        )}
                      </p>
                    </div>
                    {isMine(r) && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete your review"
                        className="text-(--color-danger)"
                        onClick={() => setDeleting(r)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                  {r.message && <p className="mt-2 whitespace-pre-line text-sm text-fg">{r.message}</p>}
                </li>
              ))}
            </ul>

            <div className="mt-2 flex justify-center">
              {visible < shown.length ? (
                <Button variant="outline" size="sm" onClick={() => setVisible((v) => v + PAGE)}>
                  Show more reviews
                </Button>
              ) : reviews.hasNextPage ? (
                <Button variant="outline" size="sm" loading={reviews.isFetchingNextPage} onClick={() => void reviews.fetchNextPage()}>
                  Load older reviews
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <WriteReviewDialog
        open={writeOpen}
        onOpenChange={setWriteOpen}
        pid={pid}
        productId={productId}
        storeId={storeId}
        onDone={onWritten}
      />

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent title="Delete your review?" description="It is removed from this product straight away.">
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => deleting && remove.mutate(deleting._id)}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/**
 * Reviews are open only to buyers who have received the item: before showing
 * the form we look for a delivered order of the viewer's that contains it.
 */
function WriteReviewDialog({
  open,
  onOpenChange,
  pid,
  productId,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pid: string;
  productId: number | string;
  storeId?: number | string | null;
  onDone: () => void;
}) {
  const eligibility = useQuery({
    queryKey: ["review-eligibility", pid],
    enabled: open,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      // Delivered orders are few; check their lines for this product.
      const first = await account.orders({ page: 1, take: 100 });
      const delivered = first.items.filter((o) => DELIVERED.has(String(o.status).toLowerCase()));
      for (const o of delivered.slice(0, 25)) {
        if (!o.order_id) continue;
        try {
          const detail = await commerce.buyerOrder(o.order_id);
          if (detail.orderItems?.some((i) => Number(i.productId) === Number(productId))) return true;
        } catch {
          /* one unreadable order must not block the rest */
        }
      }
      return false;
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Write a review" description="Tell other buyers how this item worked out for you.">
        {eligibility.isPending ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : eligibility.data ? (
          <ReviewForm
            onCancel={() => onOpenChange(false)}
            submit={(rating, message) => commerce.reviewProduct({ product_id: pid, rating, message })}
            onDone={() => {
              onOpenChange(false);
              onDone();
            }}
          />
        ) : (
          <div className="space-y-3 text-sm text-fg-secondary">
            <p>
              Reviews are open to buyers who have received this item, so every review reflects a real
              purchase.
            </p>
            <p>
              Once an order with this item is marked delivered, you can review it here or from{" "}
              <Link href="/account/orders" className="font-medium text-brand-600 hover:underline">
                My orders
              </Link>
              .
            </p>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>OK</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Stars plus a written review. Shared by the product page and My orders. */
export function ReviewForm({
  submit,
  onDone,
  onCancel,
  submitLabel = "Post review",
  placeholder = "What did you like or dislike? How was the quality, and did it match the description?",
}: {
  submit: (rating: number, message: string) => Promise<unknown>;
  onDone: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  placeholder?: string;
}) {
  const [rating, setRating] = React.useState(0);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState<string>();
  const post = useMutation({
    mutationFn: () => submit(rating, message.trim()),
    onSuccess: () => {
      toast.success("Thanks — your review is live");
      setRating(0);
      setMessage("");
      onDone();
    },
    onError: (e) => toast.error("Could not post your review", { description: e instanceof Error ? e.message : undefined }),
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return setError("Choose a star rating");
        if (message.trim().length < 10) return setError("Write at least a sentence (10+ characters)");
        setError(undefined);
        post.mutate();
      }}
    >
      <StarInput value={rating} onChange={(v) => { setRating(v); setError(undefined); }} />
      <Field label="Your review" required htmlFor="rv-msg" error={error}>
        <Textarea
          id="rv-msg"
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={placeholder}
        />
      </Field>
      <DialogFooter>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={post.isPending}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
