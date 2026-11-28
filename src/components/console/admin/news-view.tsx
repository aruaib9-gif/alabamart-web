"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { admin } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils";
import type { NewsArticle } from "@/types/admin";
import { ConfirmDialog, ErrorNotice, SearchBox, Toolbar, toastError } from "./shared";

const CATEGORIES = ["News", "Updates", "Events", "Blog", "Press Release"];

const blank = { title: "", description: "", content: "", category: "News", author: "Admin" };

/** News and blog posts shown on the storefront. */
export function AdminNewsView() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<NewsArticle | null>(null);
  const [deleting, setDeleting] = React.useState<NewsArticle | null>(null);
  const [form, setForm] = React.useState(blank);
  const [files, setFiles] = React.useState<{ image?: File; video?: File; thumbnail?: File }>({});

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "news"],
    queryFn: () => admin.news({ take: 100 }),
  });

  const q = search.trim().toLowerCase();
  const rows = (data?.items ?? []).filter(
    (n) =>
      (!category || n.category === category) &&
      (!q || [n.title, n.description, n.author].some((f) => f?.toLowerCase().includes(q))),
  );

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "news"] });

  const save = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("description", form.description.trim());
      fd.append("content", form.content);
      fd.append("category", form.category);
      fd.append("author", form.author.trim() || "Admin");
      if (files.image) fd.append("image", files.image);
      if (files.video) fd.append("video", files.video);
      if (files.thumbnail) fd.append("thumbnail", files.thumbnail);
      return admin.saveNews(fd, editing?.id);
    },
    onSuccess: () => {
      toast.success(editing ? "Article updated" : "Article published");
      setOpen(false);
      invalidate();
    },
    onError: toastError("Could not save the article"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => admin.deleteNews(id),
    onSuccess: () => {
      toast.success("Article deleted");
      setDeleting(null);
      invalidate();
    },
    onError: toastError("Could not delete the article"),
  });

  function openForm(n?: NewsArticle) {
    setEditing(n ?? null);
    setForm(
      n
        ? {
            title: n.title,
            description: n.description,
            content: n.content ?? "",
            category: n.category ?? "News",
            author: n.author ?? "Admin",
          }
        : blank,
    );
    setFiles({});
    setOpen(true);
  }

  return (
    <>
      <PageHeader
        title="News & blog"
        description={data ? `${formatNumber(data.items.length)} articles` : "Announcements and stories for buyers and sellers."}
        action={
          <Button onClick={() => openForm()}>
            <Plus className="size-4" /> New article
          </Button>
        }
      />
      <Toolbar>
        <SearchBox value={search} onChange={setSearch} placeholder="Search articles" />
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-44" aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Toolbar>

      {error ? (
        <ErrorNotice error={error} title="Could not load articles" />
      ) : isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No articles" description="Publish your first update for buyers and sellers." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((n) => (
            <Card key={n.id} className="flex flex-col overflow-hidden">
              {n.image || n.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-supplied hosts
                <img src={n.thumbnail ?? n.image ?? ""} alt="" className="aspect-[16/9] w-full bg-surface-sunken object-cover" />
              ) : (
                <div className="aspect-[16/9] w-full bg-surface-sunken" />
              )}
              <div className="flex flex-1 flex-col p-4">
                <div className="mb-2 flex items-center gap-2 text-xs text-fg-muted">
                  {n.category && <Badge variant="soft">{n.category}</Badge>}
                  <span>{formatDate(n.createdAt)}</span>
                  <span className="ml-auto inline-flex items-center gap-1">
                    <Eye className="size-3.5" /> {n.views ?? 0}
                  </span>
                </div>
                <h3 className="line-clamp-2 font-semibold text-fg">{n.title}</h3>
                <p className="mt-1 line-clamp-3 flex-1 text-sm text-fg-muted">{n.description}</p>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                  <span className="text-xs text-fg-muted">By {n.author || "Admin"}</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${n.title}`} onClick={() => openForm(n)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${n.title}`}
                      className="text-(--color-danger)"
                      onClick={() => setDeleting(n)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit article" : "New article"} className="max-w-2xl">
          <form
            className="max-h-[70vh] space-y-4 overflow-y-auto pr-1"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label="Title" required htmlFor="nw-title">
              <Input id="nw-title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Summary" required htmlFor="nw-desc" hint="Shown on cards and in previews.">
              <Textarea id="nw-desc" rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <Field label="Full article" htmlFor="nw-content">
              <Textarea id="nw-content" rows={8} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="nw-cat">
                <Select id="nw-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Author" htmlFor="nw-author">
                <Input id="nw-author" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FileField label="Cover image" accept="image/*" current={editing?.image} onChange={(f) => setFiles((x) => ({ ...x, image: f }))} />
              <FileField label="Thumbnail" accept="image/*" current={editing?.thumbnail} onChange={(f) => setFiles((x) => ({ ...x, thumbnail: f }))} />
              <FileField label="Video" accept="video/*" current={editing?.video} onChange={(f) => setFiles((x) => ({ ...x, video: f }))} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                {editing ? "Save changes" : "Publish"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.title ?? ""}”?`}
        description="It is removed from the storefront immediately."
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </>
  );
}

function FileField({
  label,
  accept,
  current,
  onChange,
}: {
  label: string;
  accept: string;
  current?: string | null;
  onChange: (file: File | undefined) => void;
}) {
  const id = React.useId();
  return (
    <Field label={label} htmlFor={id} hint={current ? "Leave empty to keep the current file." : undefined}>
      <input
        id={id}
        type="file"
        accept={accept}
        onChange={(e) => onChange(e.target.files?.[0])}
        className="block w-full text-xs text-fg-muted file:mr-2 file:rounded-md file:border file:border-line file:bg-surface file:px-2 file:py-1.5 file:text-xs file:font-medium file:text-fg hover:file:bg-surface-sunken"
      />
    </Field>
  );
}
