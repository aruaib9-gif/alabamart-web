import { RequireAuth } from "@/components/auth/require-auth";
import { AccountNav } from "@/components/account/account-nav";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-4">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "My account" }]}
      />
      <RequireAuth>
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          <aside className="lg:sticky lg:top-36 lg:self-start">
            <AccountNav />
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </RequireAuth>
    </div>
  );
}
