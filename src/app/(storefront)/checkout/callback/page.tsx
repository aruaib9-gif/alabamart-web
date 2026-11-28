import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { PaymentCallback } from "@/components/cart/payment-callback";

export const metadata: Metadata = {
  title: "Confirming payment",
  robots: { index: false, follow: false },
};

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-80 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-fg-muted" aria-label="Loading" />
        </div>
      }
    >
      <PaymentCallback />
    </Suspense>
  );
}
