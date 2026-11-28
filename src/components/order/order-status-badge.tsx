import { Badge } from "@/components/ui/badge";

const TONE: Record<string, React.ComponentProps<typeof Badge>["variant"]> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  packed: "info",
  shipped: "info",
  out_for_delivery: "info",
  delivered: "success",
  completed: "success",
  cancelled: "danger",
  returned: "danger",
  refunded: "neutral",
  failed: "danger",
  paid: "success",
};

export function OrderStatusBadge({ status }: { status: string | null | undefined }) {
  const key = String(status ?? "pending").toLowerCase().replace(/[\s-]+/g, "_");
  const label = key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return (
    <Badge variant={TONE[key] ?? "neutral"} size="md">
      {label}
    </Badge>
  );
}
