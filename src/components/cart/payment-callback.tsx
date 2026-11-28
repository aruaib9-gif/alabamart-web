"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { commerce } from "@/lib/api";
import { clearGuestSession, readGuestSession } from "@/lib/guest-session";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";

/**
 * Where Paystack returns the buyer after payment.
 *
 * Verification is polled rather than asked once: the provider's webhook and
 * our redirect race each other, so a first "not yet" is normal. Four attempts
 * five seconds apart, matching the previous build, then we fall back to
 * "processing" rather than claiming failure — the money may well have left
 * the buyer's account.
 *
 * The cart is cleared only on a confirmed success, so an abandoned or failed
 * payment leaves the basket intact.
 */

const MAX_POLLS = 4;
const POLL_INTERVAL_MS = 5000;

type State = "verifying" | "success" | "failed" | "processing" | "no_reference";

/**
 * Paystack's own transaction states, which live in `data.status`.
 *
 * The envelope's `status: true` only means the lookup reached Paystack — an
 * abandoned payment verifies "successfully" with `data.status: "abandoned"`.
 * Treating the envelope flag as payment confirmation would clear the buyer's
 * cart and show a receipt for money that never moved, so the gateway state
 * is what decides here.
 */
const PAID = ["success"];
const DEAD = ["failed", "abandoned", "reversed", "cancelled", "declined"];

export function PaymentCallback() {
  const searchParams = useSearchParams();
  const { isAuthenticated, hydrated } = useAuth();
  const clearCart = useCartStore((s) => s.clear);

  // Paystack sends `reference`; `trxref` is the legacy duplicate.
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");

  const [state, setState] = React.useState<State>(reference ? "verifying" : "no_reference");
  const [message, setMessage] = React.useState("");
  const [amount, setAmount] = React.useState<number | null>(null);

  const started = React.useRef(false);
  const polls = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const verify = React.useCallback(
    async (ref: string, authed: boolean) => {
      const guest = readGuestSession();
      try {
        const body = authed
          ? await commerce.verifyPayment(ref)
          : await commerce.verifyGuestPayment(ref, guest?.guest.email ?? "");

        const raw = body as unknown as {
          status?: boolean;
          message?: string;
          data?: {
            status?: string;
            gateway_response?: string;
            amount?: number;
            total_amount?: number;
          };
        };

        const gateway = String(raw.data?.status ?? "").toLowerCase();

        if (raw.status && PAID.includes(gateway)) {
          const paid = raw.data?.total_amount ?? raw.data?.amount;
          if (typeof paid === "number") {
            // Paystack reports kobo; our own order fields report naira.
            setAmount(raw.data?.amount !== undefined ? paid / 100 : paid);
          } else if (guest?.total) {
            setAmount(guest.total);
          }
          // Only a confirmed payment empties the basket.
          clearCart();
          clearGuestSession();
          setState("success");
          return;
        }

        if (DEAD.includes(gateway)) {
          setMessage(
            raw.data?.gateway_response ||
              "The payment was not completed, so no money has been taken.",
          );
          setState("failed");
          return;
        }

        // No gateway state yet, or an explicitly pending one: keep polling.
        if (polls.current < MAX_POLLS) {
          polls.current += 1;
          timer.current = setTimeout(() => void verify(ref, authed), POLL_INTERVAL_MS);
        } else {
          setState("processing");
        }
      } catch (error) {
        if (polls.current < MAX_POLLS) {
          polls.current += 1;
          timer.current = setTimeout(() => void verify(ref, authed), POLL_INTERVAL_MS);
          return;
        }
        setMessage(
          error instanceof Error
            ? error.message
            : "We could not confirm your payment automatically.",
        );
        setState("failed");
      }
    },
    [clearCart],
  );

  React.useEffect(() => {
    if (!reference || !hydrated || started.current) return;
    started.current = true;
    void verify(reference, isAuthenticated);
  }, [reference, hydrated, isAuthenticated, verify]);

  function retry() {
    if (!reference) return;
    polls.current = 0;
    setState("verifying");
    setMessage("");
    void verify(reference, isAuthenticated);
  }

  // ── Views ────────────────────────────────────────────────────────────────

  if (state === "no_reference") {
    return (
      <Shell
        icon={<XCircle className="size-8 text-(--color-danger)" />}
        tone="danger"
        title="No payment reference"
        body="We did not receive a payment reference, so there is nothing to confirm. If you were charged, contact support with your bank receipt."
      >
        <Button asChild block>
          <Link href="/cart">Back to cart</Link>
        </Button>
      </Shell>
    );
  }

  if (state === "verifying") {
    return (
      <Shell
        icon={<Loader2 className="size-8 animate-spin text-brand-600" />}
        tone="brand"
        title="Confirming your payment"
        body="This takes a few seconds. Please don't close this page or press back."
      >
        <p className="text-center text-xs text-fg-muted">Reference: {reference}</p>
      </Shell>
    );
  }

  if (state === "success") {
    return (
      <Shell
        icon={<CheckCircle2 className="size-8 text-(--color-success)" />}
        tone="success"
        title="Payment confirmed"
        body={
          amount
            ? `We received ${formatPrice(amount)}. Your receipt is on its way by email.`
            : "Your order is in and your receipt is on its way by email."
        }
      >
        <p className="text-center text-sm text-fg-muted">
          Order reference <span className="font-semibold text-fg">{reference}</span>
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild block>
            <Link href={`/track-order?ref=${encodeURIComponent(reference!)}`}>
              Track this order
            </Link>
          </Button>
          <Button asChild block variant="outline">
            <Link href="/">Continue shopping</Link>
          </Button>
        </div>
      </Shell>
    );
  }

  if (state === "processing") {
    return (
      <Shell
        icon={<Clock className="size-8 text-(--color-warning)" />}
        tone="warning"
        title="Payment is still processing"
        body="Your bank has not confirmed this yet. It usually clears within a few minutes — we will email you as soon as it does. Do not pay again."
      >
        <p className="text-center text-sm text-fg-muted">
          Reference <span className="font-semibold text-fg">{reference}</span>
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button block onClick={retry}>
            Check again
          </Button>
          <Button asChild block variant="outline">
            <Link href={`/track-order?ref=${encodeURIComponent(reference!)}`}>Track order</Link>
          </Button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      icon={<XCircle className="size-8 text-(--color-danger)" />}
      tone="danger"
      title="Payment was not completed"
      body={
        message ||
        "The payment did not go through. Your cart is still saved, so you can try again."
      }
    >
      <p className="text-center text-sm text-fg-muted">
        Reference <span className="font-semibold text-fg">{reference}</span>
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild block>
          <Link href="/checkout">Try again</Link>
        </Button>
        <Button block variant="outline" onClick={retry}>
          Re-check payment
        </Button>
      </div>
      <p className="text-center text-xs text-fg-muted">
        If money left your account, don&apos;t pay again —{" "}
        <Link href="/contact" className="underline hover:text-brand-600">
          contact support
        </Link>{" "}
        with the reference above.
      </p>
    </Shell>
  );
}

function Shell({
  icon,
  tone,
  title,
  body,
  children,
}: {
  icon: React.ReactNode;
  tone: "brand" | "success" | "danger" | "warning";
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  const bg = {
    brand: "bg-brand-50",
    success: "bg-(--color-success-soft)",
    danger: "bg-(--color-danger-soft)",
    warning: "bg-(--color-warning-soft)",
  }[tone];

  return (
    <div className="container-page max-w-xl py-14">
      <div className="text-center">
        <span className={`mx-auto grid size-16 place-items-center rounded-full ${bg}`}>
          {icon}
        </span>
        <h1 className="mt-4 text-2xl font-bold text-fg">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-muted">{body}</p>
      </div>
      {children && (
        <Card className="mt-8">
          <CardContent className="space-y-4">{children}</CardContent>
        </Card>
      )}
    </div>
  );
}
