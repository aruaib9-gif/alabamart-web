"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Store, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { formatPrice } from "@/lib/utils";
import { useEffect, useState } from "react";
import { imageSrc } from "@/lib/utils/product";

export function CartView() {
  const { items, groups, subtotal, savings, count, setQuantity, remove, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // The cart lives in localStorage, so render nothing definite until hydrated.
  if (!mounted) {
    return <div className="skeleton h-80 w-full rounded-lg" />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Your cart is empty"
        description="Browse the marketplace and add something you like — your cart is saved on this device."
        action={
          <Button asChild size="lg">
            <Link href="/">Start shopping</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {groups.map((group) => (
          <Card key={String(group.storeId)}>
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <Store className="size-4 text-fg-muted" />
              <span className="text-sm font-semibold text-fg">{group.storeName}</span>
              <span className="ml-auto text-xs text-fg-muted">
                {group.items.length} item{group.items.length === 1 ? "" : "s"}
              </span>
            </div>
            <ul className="divide-y divide-(--border-subtle)">
              {group.items.map((item) => (
                <li key={item.key} className="flex gap-3 p-4">
                  <Link
                    href={`/product/${item.slug}-p-${item.pid}`}
                    className="relative size-20 shrink-0 overflow-hidden rounded-md border border-line bg-white sm:size-24"
                  >
                    <Image
                      src={imageSrc(item.image)}
                      alt=""
                      fill
                      sizes="96px"
                      className="object-contain p-1.5"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        href={`/product/${item.slug}-p-${item.pid}`}
                        className="line-clamp-2 text-sm text-fg hover:text-brand-600"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item.key)}
                        aria-label={`Remove ${item.title} from cart`}
                        className="shrink-0 rounded-md p-1.5 text-fg-muted hover:bg-(--color-danger-soft) hover:text-(--color-danger)"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                      <QuantityStepper
                        value={item.quantity}
                        max={item.maxQuantity}
                        onChange={(q) => setQuantity(item.key, q)}
                        size="sm"
                      />
                      <div className="text-right">
                        <p className="text-base font-bold text-fg">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                        {item.quantity > 1 && (
                          <p className="text-2xs text-fg-muted">
                            {formatPrice(item.price)} each
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}

        <div className="flex justify-between">
          <Button asChild variant="outline">
            <Link href="/">Continue shopping</Link>
          </Button>
          <Button variant="ghost" onClick={clear} className="text-(--color-danger)">
            <Trash2 className="size-4" /> Empty cart
          </Button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-36 lg:self-start">
        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-bold text-fg">Order summary</h2>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-fg-muted">
                  Subtotal ({count} item{count === 1 ? "" : "s"})
                </dt>
                <dd className="font-medium text-fg">{formatPrice(subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between">
                  <dt className="text-fg-muted">You save</dt>
                  <dd className="font-medium text-(--color-success)">
                    −{formatPrice(savings)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-fg-muted">Delivery</dt>
                <dd className="text-fg-muted">Calculated at checkout</dd>
              </div>
            </dl>

            <hr className="border-line" />

            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-fg">Total</span>
              <span className="text-xl font-bold text-fg">{formatPrice(subtotal)}</span>
            </div>

            <Button asChild size="lg" block>
              <Link href="/checkout">Proceed to checkout</Link>
            </Button>

            <p className="text-center text-2xs text-fg-muted">
              Secure payment via Paystack — card, bank transfer or USSD.
            </p>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
