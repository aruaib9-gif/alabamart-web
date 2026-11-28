"use client";

import {
  Banknote,
  BadgeCheck,
  FileSearch,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  ListTree,
  MessageSquare,
  Newspaper,
  Package,
  Rocket,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserCheck,
  Users,
} from "lucide-react";
import { ConsoleShell, type ConsoleNavGroup } from "@/components/console/console-shell";
import { RequireAuth } from "@/components/auth/require-auth";

const groups: ConsoleNavGroup[] = [
  { items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true }] },
  {
    title: "Orders",
    items: [
      { href: "/admin/orders", label: "All orders", icon: ShoppingBag },
      { href: "/admin/guest-orders", label: "Guest orders", icon: ShoppingCart },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: FolderTree },
      { href: "/admin/sub-categories", label: "Sub-categories", icon: ListTree },
      { href: "/admin/banners", label: "Banners", icon: ImageIcon },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/admin/sellers", label: "Sellers & stores", icon: Store },
      { href: "/admin/seller-requests", label: "Seller requests", icon: UserCheck },
      { href: "/admin/users", label: "Users", icon: Users },
    ],
  },
  {
    title: "Approvals",
    items: [
      { href: "/admin/boosts", label: "Boost requests", icon: Rocket },
      { href: "/admin/subaccounts", label: "Payout accounts", icon: BadgeCheck },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/admin/settlements", label: "Settlements", icon: Banknote },
      { href: "/admin/settlement-audit", label: "Settlement audit", icon: FileSearch },
      { href: "/admin/invoices", label: "Invoices", icon: FileText },
    ],
  },
  {
    title: "Content & support",
    items: [
      { href: "/admin/news", label: "News & blog", icon: Newspaper },
      { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
    ],
  },
  {
    title: "System",
    items: [{ href: "/admin/settings", label: "Settings", icon: Settings }],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth roles={["admin", "super_admin"]}>
      <ConsoleShell title="Admin console" groups={groups} accent="plum">
        {children}
      </ConsoleShell>
    </RequireAuth>
  );
}
