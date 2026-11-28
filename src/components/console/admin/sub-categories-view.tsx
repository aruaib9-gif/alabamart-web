"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { admin, catalog } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatNumber } from "@/lib/utils";
import type { AdminSubCategory } from "@/types/admin";
import { ConfirmDialog, ErrorNotice, ImageField, SearchBox, Toolbar, toastError } from "./shared";

const blank = { name: "", description: "", category_id: "", image: "", bannerImg: "" };

export function AdminSubCategoriesView() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 350);
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminSubCategory | null>(null);
  const [form, setForm] = React.useState(blank);
  const [deleting, setDeleting] = React.useState<AdminSubCategory | null>(null);
  const [positions, setPositions] = React.useState<Record<string, string>>({});

  const list = useQuery({
    queryKey: ["admin", "sub-categories", { page, search: debounced }],
    queryFn: () => admin.subCategories({ page, take: 20, search: debounced || undefined }),
    placeholderData: keepPreviousData,
  });

  const departments = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => catalog.categoryTree(),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "sub-categories"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category_id: form.category_id,
        image: form.image || null,
        bannerImg: form.bannerImg || null,
      };
      return editing
        ? admin.updateSubCategory(editing._id, payload)
        : admin.createSubCategory(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Sub-category updated" : "Sub-category created");
      setOpen(false);
      invalidate();
    },
    onError: toastError("Could not save the sub-category"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => admin.deleteSubCategory(id),
    onSuccess: () => {
      toast.success("Sub-category deleted");
      setDeleting(null);
      invalidate();
    },
    onError: toastError("Could not delete the sub-category"),
  });

  const reposition = useMutation({
    mutationFn: ({ id, position }: { id: string; position: number }) =>
      admin.setSubCategoryPosition(id, position),
    onSuccess: (_d, v) => {
      toast.success("Position updated");
      setPositions((p) => {
        const next = { ...p };
        delete next[v.id];
        return next;
      });
      invalidate();
    },
    onError: toastError("Could not update the position"),
  });

  function openForm(sub?: AdminSubCategory) {
    setEditing(sub ?? null);
    setForm(
      sub
        ? {
            name: sub.name,
            description: sub.description ?? "",
            category_id: String(sub.category_id ?? ""),
            image: sub.image ?? "",
            bannerImg: sub.bannerImg ?? "",
          }
        : blank,
    );
    setOpen(true);
  }

  const columns: Column<AdminSubCategory>[] = [
    {
      key: "name",
      header: "Sub-category",
      cell: (s) => (
        <div className="flex items-center gap-3">
          {s.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin-supplied hosts
            <img src={s.image} alt="" className="size-10 shrink-0 rounded-md border border-line bg-white object-cover" />
          ) : (
            <span className="size-10 shrink-0 rounded-md bg-surface-sunken" />
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{s.name}</span>
            <span className="block truncate text-xs text-fg-muted">/{s.slug}</span>
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Department",
      cell: (s) => <span className="text-fg-muted">{s.category?.name ?? "—"}</span>,
    },
    {
      key: "description",
      header: "Description",
      hideOnMobile: true,
      cell: (s) => <span className="line-clamp-2 max-w-xs text-fg-muted">{s.description || "—"}</span>,
    },
    {
      key: "position",
      header: "Position",
      cell: (s) => {
        const draft = positions[s._id];
        const dirty = draft !== undefined && Number(draft) !== Number(s.position ?? 0);
        return (
          <div className="flex items-center gap-1.5">
            <Input
              type="number"
              min={0}
              className="h-8 w-16 text-xs"
              aria-label={`Position of ${s.name}`}
              value={draft ?? String(s.position ?? 0)}
              onChange={(e) => setPositions((p) => ({ ...p, [s._id]: e.target.value }))}
            />
            {dirty && (
              <Button
                size="sm"
                variant="subtle"
                loading={reposition.isPending && reposition.variables?.id === s._id}
                onClick={() => reposition.mutate({ id: s._id, position: Number(draft) })}
              >
                Save
              </Button>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (s) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${s.name}`} onClick={() => openForm(s)}>
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${s.name}`}
            className="text-(--color-danger)"
            onClick={() => setDeleting(s)}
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
        title="Sub-categories"
        description={
          list.data
            ? `${formatNumber(list.data.totalItems)} sub-categories. Lower positions show first.`
            : "The aisles inside each department."
        }
        action={
          <Button onClick={() => openForm()}>
            <Plus className="size-4" /> New sub-category
          </Button>
        }
      />
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search sub-categories"
        />
      </Toolbar>

      {list.error ? (
        <ErrorNotice error={list.error} title="Could not load sub-categories" />
      ) : (
        <DataTable
          columns={columns}
          rows={list.data?.items ?? []}
          rowKey={(s) => s._id}
          loading={list.isPending}
          emptyTitle="No sub-categories"
        />
      )}
      {list.data && list.data.totalPages > 1 && (
        <Pagination page={page} totalPages={list.data.totalPages} onChange={setPage} className="mt-6" />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit sub-category" : "New sub-category"}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label="Name" required htmlFor="sc-name">
              <Input id="sc-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Department" required htmlFor="sc-cat">
              <Select
                id="sc-cat"
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              >
                <option value="">Choose a department</option>
                {(departments.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description" required htmlFor="sc-desc">
              <Textarea
                id="sc-desc"
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <ImageField
              id="sc-image"
              label="Cover image"
              required={!editing}
              value={form.image}
              onChange={(image) => setForm((f) => ({ ...f, image }))}
            />
            <ImageField
              id="sc-banner"
              label="Banner image"
              value={form.bannerImg}
              onChange={(bannerImg) => setForm((f) => ({ ...f, bannerImg }))}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                {editing ? "Save changes" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "sub-category"}?`}
        description="Products filed under it will no longer appear in this aisle."
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting._id)}
      />
    </>
  );
}
