"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Mail, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { admin } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { IndividualSeller, StoreRow } from "@/types/admin";
import {
  BackLink,
  DecisionDialog,
  DetailList,
  ErrorNotice,
  Panel,
  SearchBox,
  SegmentedTabs,
  StatusBadge,
  Toolbar,
  humanize,
  toastError,
} from "./shared";

/**
 * The seller onboarding queue: corporate store applications awaiting KYC
 * review, and individual (reseller) applications.
 */
export function AdminSellerRequests() {
  const router = useRouter();
  const [tab, setTab] = React.useState<"corporate" | "individual">("corporate");
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 350);

  const corporate = useQuery({
    queryKey: ["admin", "stores", { page, search: debounced, sellerStatus: "pending" }],
    queryFn: () =>
      admin.stores({ page, take: 20, search: debounced || undefined, sellerStatus: "pending" }),
    placeholderData: keepPreviousData,
    enabled: tab === "corporate",
  });

  const individual = useQuery({
    queryKey: ["admin", "individual-sellers", { page, search: debounced }],
    queryFn: () => admin.individualSellers({ page, take: 20, search: debounced || undefined }),
    placeholderData: keepPreviousData,
    enabled: tab === "individual",
  });

  const corporateCols: Column<StoreRow>[] = [
    {
      key: "store",
      header: "Store",
      cell: (s) => (
        <div className="flex items-center gap-3">
          {s.logo_upload ? (
            // eslint-disable-next-line @next/next/no-img-element -- seller-supplied hosts
            <img src={s.logo_upload} alt="" className="size-9 shrink-0 rounded-full border border-line object-cover" />
          ) : (
            <span className="size-9 shrink-0 rounded-full bg-surface-sunken" />
          )}
          <span className="min-w-0">
            <span className="block truncate font-medium">{s.store_name}</span>
            <span className="block text-xs text-fg-muted">ID {s.id}</span>
          </span>
        </div>
      ),
    },
    { key: "owner", header: "Applicant", cell: (s) => s.name ?? "—" },
    {
      key: "contact",
      header: "Contact",
      cell: (s) => (
        <span className="block text-fg-muted">
          <span className="block">{s.email}</span>
          <span className="block text-xs">{[s.code, s.phone].filter(Boolean).join(" ")}</span>
        </span>
      ),
    },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
  ];

  const individualCols: Column<IndividualSeller>[] = [
    { key: "name", header: "Applicant", cell: (s) => <span className="font-medium">{s.name}</span> },
    {
      key: "contact",
      header: "Contact",
      cell: (s) => (
        <span className="block text-fg-muted">
          <span className="block">{s.email}</span>
          <span className="block text-xs">{[s.code, s.phone].filter(Boolean).join(" ")}</span>
        </span>
      ),
    },
    { key: "location", header: "Location", cell: (s) => <span className="text-fg-muted">{s.business_location || "—"}</span> },
    { key: "interest", header: "Interest", cell: (s) => <span className="text-fg-muted">{s.interest || "—"}</span> },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
  ];

  const active = tab === "corporate" ? corporate : individual;

  return (
    <>
      <PageHeader
        title="Seller requests"
        description={
          active.data ? `${formatNumber(active.data.totalItems)} ${tab} applications` : "Applications waiting for review."
        }
      />
      <SegmentedTabs
        value={tab}
        onChange={(t) => {
          setTab(t);
          setPage(1);
        }}
        options={[
          { value: "corporate", label: "Corporate stores", count: corporate.data?.totalItems },
          { value: "individual", label: "Individual sellers", count: individual.data?.totalItems },
        ]}
      />
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search applicants"
        />
      </Toolbar>

      {active.error ? (
        <ErrorNotice error={active.error} title="Could not load applications" />
      ) : tab === "corporate" ? (
        <DataTable
          columns={corporateCols}
          rows={corporate.data?.items ?? []}
          rowKey={(s) => s.id}
          loading={corporate.isPending}
          onRowClick={(s) => router.push(`/admin/sellers/${s.id}`)}
          emptyTitle="No pending store applications"
          emptyDescription="New corporate sellers appear here until they are approved or rejected."
        />
      ) : (
        <DataTable
          columns={individualCols}
          rows={individual.data?.items ?? []}
          rowKey={(s) => s.id}
          loading={individual.isPending}
          onRowClick={(s) => router.push(`/admin/seller-requests/individual/${s.id}`)}
          emptyTitle="No individual applications"
        />
      )}

      {active.data && active.data.totalPages > 1 && (
        <Pagination page={page} totalPages={active.data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}

/** Ask the applicant for more paperwork by email. */
export function RequestDocumentsDialog({
  open,
  onOpenChange,
  loading,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  onSubmit: (message: string) => void;
}) {
  const [message, setMessage] = React.useState("");
  React.useEffect(() => {
    if (open) setMessage("");
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Request more documents" description="The applicant receives this message by email.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(message.trim());
          }}
        >
          <Field label="Message" required htmlFor="req-docs">
            <Textarea
              id="req-docs"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Please upload a clearer copy of your CAC certificate."
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Send request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminIndividualSellerReview({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [decision, setDecision] = React.useState<"approved" | "rejected" | null>(null);
  const [docsOpen, setDocsOpen] = React.useState(false);

  const { data: seller, isPending, error } = useQuery({
    queryKey: ["admin", "individual-seller", id],
    queryFn: () => admin.individualSeller(id),
  });

  const decide = useMutation({
    mutationFn: ({ status, remark }: { status: string; remark: string }) =>
      admin.setIndividualSellerStatus(id, status, remark),
    onSuccess: (_d, v) => {
      toast.success(v.status === "approved" ? "Seller approved" : "Seller rejected");
      setDecision(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "individual-sellers"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "individual-seller", id] });
      router.push("/admin/seller-requests");
    },
    onError: toastError("Could not update the application"),
  });

  const requestDocs = useMutation({
    mutationFn: (subject: string) => admin.requestIndividualDocuments(id, subject),
    onSuccess: () => {
      toast.success("Request sent");
      setDocsOpen(false);
    },
    onError: toastError("Could not send the request"),
  });

  if (isPending) return <Skeleton className="h-80 w-full" />;
  if (error || !seller)
    return (
      <>
        <BackLink href="/admin/seller-requests">Seller requests</BackLink>
        <ErrorNotice error={error} title="Could not load this application" />
      </>
    );

  const pending = String(seller.status).toLowerCase() === "pending";

  return (
    <>
      <BackLink href="/admin/seller-requests">Seller requests</BackLink>
      <PageHeader
        title={seller.name}
        description={`Individual seller · applied ${formatDateTime(seller.createdAt)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDocsOpen(true)}>
              <Mail className="size-4" /> Request documents
            </Button>
            {String(seller.status).toLowerCase() !== "rejected" && (
              <Button variant="danger" onClick={() => setDecision("rejected")}>
                <X className="size-4" /> Reject
              </Button>
            )}
            {String(seller.status).toLowerCase() !== "approved" && (
              <Button onClick={() => setDecision("approved")}>
                <Check className="size-4" /> Approve
              </Button>
            )}
          </div>
        }
      />
      <div className="mb-5">
        <StatusBadge status={seller.status} />
        {!pending && seller.status_remark && (
          <span className="ml-2 text-sm text-fg-muted">“{seller.status_remark}”</span>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Applicant">
          <DetailList
            items={[
              ["Name", seller.name],
              ["Email", seller.email],
              ["Phone", [seller.code, seller.phone].filter(Boolean).join(" ")],
              ["Age", seller.age],
              ["Gender", humanize(seller.gender)],
              ["Language", seller.language?.toUpperCase()],
            ]}
            columns={2}
          />
        </Panel>
        <Panel title="Business">
          <DetailList
            items={[
              ["Location", seller.business_location],
              ["Interest", seller.interest],
              ["Education", humanize(seller.education?.replace(/([a-z])([A-Z])/g, "$1 $2"))],
              ["Residency", humanize(seller.visa_status)],
            ]}
            columns={2}
          />
        </Panel>
      </div>

      <DecisionDialog
        open={!!decision}
        onOpenChange={(o) => !o && setDecision(null)}
        subject="this seller"
        decision={decision ?? "approved"}
        remarkRequired={decision === "rejected"}
        loading={decide.isPending}
        onSubmit={(remark) => decision && decide.mutate({ status: decision, remark })}
      />
      <RequestDocumentsDialog
        open={docsOpen}
        onOpenChange={setDocsOpen}
        loading={requestDocs.isPending}
        onSubmit={(m) => requestDocs.mutate(m)}
      />
    </>
  );
}
