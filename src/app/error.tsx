"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Replace with your error reporter when one is wired up.
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-(--color-danger-soft)">
        <AlertTriangle className="size-8 text-(--color-danger)" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-fg">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-fg-muted">
        We hit an unexpected error loading this page. Trying again usually fixes it.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-fg-muted">Reference: {error.digest}</p>
      )}
      <div className="mt-7 flex gap-3">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
