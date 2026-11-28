import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-brand-50">
        <SearchX className="size-8 text-brand-600" />
      </span>
      <h1 className="mt-5 text-3xl font-bold text-fg">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-fg-muted">
        The page you are looking for has moved, or never existed. Try searching for what you
        need instead.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/categories">Browse categories</Link>
        </Button>
      </div>
    </div>
  );
}
