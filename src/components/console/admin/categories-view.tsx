"use client";

import * as React from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { admin, catalog } from "@/lib/api";
import { slugify } from "@/lib/utils";
import type { Category } from "@/types/domain";

const blank = { name: "", slug: "", description: "", image: "" };

export function AdminCategoriesView() {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [form, setForm] = React.useState(blank);

  // `category/all` needs auth; fall back to the public featured list when the
  // admin token has not loaded or the endpoint refuses.
  // `category/all` is auth-gated and returns a flat list; the public tree is
  // the same data, always available, and carries the sub-categories too.
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => catalog.categoryTree(),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });

  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, slug: form.slug || slugify(form.name) };
      return editing
        ? admin.updateCategory(editing.id, payload)
        : admin.createCategory(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category created");
      setOpen(false);
      setEditing(null);
      setForm(blank);
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not save the category", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => admin.deleteCategory(id),
    onSuccess: () => {
      toast.success("Category deleted");
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not delete the category", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  function openNew() {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      image: category.image ?? "",
    });
    setOpen(true);
  }

  const columns: Column<Category>[] = [
    {
      key: "category",
      header: "Category",
      cell: (c) => (
        <div className="flex items-center gap-3">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-md border border-line bg-white">
            <Image
              src={c.image || "/images/product-placeholder.svg"}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-fg">{c.name}</span>
            <span className="block truncate text-xs text-fg-muted">/{c.slug}</span>
          </span>
        </div>
      ),
    },
    {
      key: "subs",
      header: "Sub-categories",
      cell: (c) =>
        c.sub_categories.length > 0 ? (
          <span className="text-fg-muted">
            {c.sub_categories.length}
            <span className="ml-1 hidden text-xs lg:inline">
              ({c.sub_categories.slice(0, 3).map((s) => s.name).join(", ")}
              {c.sub_categories.length > 3 ? "…" : ""})
            </span>
          </span>
        ) : (
          <span className="text-fg-muted">None</span>
        ),
    },
    {
      key: "description",
      header: "Description",
      cell: (c) => (
        <span className="line-clamp-2 max-w-md text-fg-muted">
          {c.description?.replace(/^"|"$/g, "") || "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => openEdit(c)}>
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete"
            className="text-(--color-danger)"
            onClick={() => remove.mutate(c.id)}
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
        title="Categories"
        description="The departments buyers browse on the storefront."
        action={
          <Button onClick={openNew}>
            <Plus className="size-4" /> New category
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={categories.data ?? []}
        rowKey={(c) => c.id}
        loading={categories.isPending}
        emptyTitle="No categories yet"
        emptyDescription="Create your first category to organise the catalogue."
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit category" : "New category"}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
            className="space-y-4"
          >
            <Field label="Name" required htmlFor="cat-name">
              <Input
                id="cat-name"
                required
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    slug: editing ? form.slug : slugify(e.target.value),
                  })
                }
              />
            </Field>
            <Field
              label="Slug"
              htmlFor="cat-slug"
              hint="Derived from the name for the storefront URL."
            >
              <Input
                id="cat-slug"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
              />
            </Field>
            <Field label="Description" htmlFor="cat-desc">
              <Textarea
                id="cat-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <Field label="Image URL" htmlFor="cat-image">
              <Input
                id="cat-image"
                type="url"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
            </Field>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                {editing ? "Save changes" : "Create category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
