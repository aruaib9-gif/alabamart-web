"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Pagination } from "@/components/ui/pagination";
import { admin } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { Enquiry } from "@/types/admin";
import { ConfirmDialog, ErrorNotice, toastError } from "./shared";

export function AdminEnquiriesView() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [reading, setReading] = React.useState<Enquiry | null>(null);
  const [deleting, setDeleting] = React.useState<Enquiry | null>(null);

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "enquiries", { page }],
    queryFn: () => admin.enquiries({ page, take: 20 }),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (id: string) => admin.deleteEnquiry(id),
    onSuccess: () => {
      toast.success("Enquiry deleted");
      setDeleting(null);
      setReading(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "enquiries"] });
    },
    onError: toastError("Could not delete the enquiry"),
  });

  const columns: Column<Enquiry>[] = [
    {
      key: "from",
      header: "From",
      cell: (r) => (
        <span className="block min-w-0">
          {r.name && <span className="block truncate font-medium">{r.name}</span>}
          <span className="block truncate text-brand-600">{r.email}</span>
        </span>
      ),
    },
    {
      key: "message",
      header: "Message",
      cell: (r) => <span className="line-clamp-2 max-w-xl text-fg-secondary">{r.message}</span>,
    },
    {
      key: "date",
      header: "Received",
      cell: (r) => <span className="whitespace-nowrap text-fg-muted">{formatDateTime(r.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (r) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button asChild variant="ghost" size="icon-sm" aria-label={`Reply to ${r.email}`}>
            <a href={`mailto:${r.email}?subject=${encodeURIComponent("Re: your enquiry to Alaba Marketplace")}`}>
              <Mail className="size-4" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete enquiry"
            className="text-(--color-danger)"
            onClick={() => setDeleting(r)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Enquiries"
        description={data ? `${formatNumber(data.totalItems)} messages from the contact form` : "Messages from the contact form."}
      />
      {error ? (
        <ErrorNotice error={error} title="Could not load enquiries" />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(r) => r.id}
          loading={isPending}
          onRowClick={setReading}
          emptyTitle="No enquiries yet"
          emptyDescription="Customer messages will land here."
        />
      )}
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}

      <Dialog open={!!reading} onOpenChange={(o) => !o && setReading(null)}>
        {reading && (
          <DialogContent title={`Enquiry from ${reading.name ?? reading.email}`} description={formatDateTime(reading.createdAt)}>
            <p className="whitespace-pre-wrap text-sm text-fg">{reading.message}</p>
            <DialogFooter>
              <Button variant="ghost" className="text-(--color-danger)" onClick={() => setDeleting(reading)}>
                Delete
              </Button>
              <Button asChild>
                <a href={`mailto:${reading.email}?subject=${encodeURIComponent("Re: your enquiry to Alaba Marketplace")}`}>
                  <Mail className="size-4" /> Reply by email
                </a>
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this enquiry?"
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </>
  );
}
