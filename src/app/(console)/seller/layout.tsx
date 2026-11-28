"use client";

import {
  BarChart3,
  Banknote,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Store,
} from "lucide-react";
import { ConsoleShell, type ConsoleNavGroup } from "@/components/console/console-shell";
import { RequireAuth } from "@/components/auth/require-auth";

const groups: ConsoleNavGroup[] = [
  {
    items: [
      { href: "/seller", label: "Dashboard", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Catalogue",
    items: [{ href: "/seller/products", label: "Products", icon: Package }],
  },
  {
    title: "Sales",
    items: [
      { href: "/seller/orders", label: "Orders", icon: ShoppingBag },
      { href: "/seller/payouts", label: "Payouts", icon: Banknote },
    ],
  },
  {
    title: "Store",
    items: [
      { href: "/seller/settings", label: "Store settings", icon: Store },
      { href: "/seller/insights", label: "Insights", icon: BarChart3 },
    ],
  },
];

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  // Sellers only. Every seller-centre call is scoped to the signed-in
  // account's own store, and admin accounts have none: admins manage stores
  // from /admin/sellers instead.
  return (
    <RequireAuth roles={["seller"]}>
      <ConsoleShell title="Seller centre" groups={groups}>
        {children}
      </ConsoleShell>
    </RequireAuth>
  );
}
