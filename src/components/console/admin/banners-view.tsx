"use client";

import * as React from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { admin, catalog } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const blank = { title: "", description: "", img_desk: "", img_mob: "", position: "0" };

export function AdminBannersView() {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(blank);

  // The admin list endpoint needs auth; the public landing feed is the fallback.
  const banners = useQuery({
    queryKey: ["admin", "banners"],
    queryFn: async () => {
      try {
        const page = await admin.banners({ page: 1, take: 50 });
        return page.items;
      } catch {
        return catalog.banners();
      }
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });

  const create = useMutation({
    mutationFn: () =>
      admin.createBanner({
        title: form.title || null,
        description: form.description || null,
        img_desk: form.img_desk,
        img_mob: form.img_mob || form.img_desk,
        position: Number(form.position) || 0,
        status: true,
      }),
    onSuccess: () => {
      toast.success("Banner added");
      setOpen(false);
      setForm(blank);
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not add the banner", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => admin.deleteBanner(id),
    onSuccess: () => {
      toast.success("Banner removed");
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not remove the banner", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  return (
    <>
      <PageHeader
        title="Banners"
        description="The hero carousel on the storefront home page."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> Add banner
          </Button>
        }
      />

      {banners.isPending ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-lg" />
          ))}
        </div>
      ) : (banners.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="No banners yet"
          description="Add a banner to show a promotion on the home page."
          action={<Button onClick={() => setOpen(true)}>Add your first banner</Button>}
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {banners.data?.map((banner) => (
            <li key={banner.id}>
              <Card className="overflow-hidden">
                <div className="relative aspect-[1200/400] bg-surface-sunken">
                  <Image
                    src={banner.img_desk || banner.img_mob}
                    alt={banner.title ?? "Banner"}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <CardContent className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-fg">
                      {banner.title || `Banner #${banner.id}`}
                    </p>
                    <p className="text-xs text-fg-muted">
                      Position {banner.position} · added {formatDate(banner.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={banner.status ? "success" : "neutral"}>
                      {banner.status ? "Live" : "Hidden"}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove banner"
                      className="text-(--color-danger)"
                      onClick={() => remove.mutate(banner.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Add a banner"
          description="Supply a wide desktop image and, ideally, a taller mobile crop."
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
            className="space-y-4"
          >
            <Field label="Title" htmlFor="banner-title">
              <Input
                id="banner-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Field>
            <Field label="Description" htmlFor="banner-desc">
              <Input
                id="banner-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <Field label="Desktop image URL" required htmlFor="banner-desk">
              <Input
                id="banner-desk"
                type="url"
                required
                value={form.img_desk}
                onChange={(e) => setForm({ ...form, img_desk: e.target.value })}
              />
            </Field>
            <Field
              label="Mobile image URL"
              htmlFor="banner-mob"
              hint="Optional — the desktop image is used when empty."
            >
              <Input
                id="banner-mob"
                type="url"
                value={form.img_mob}
                onChange={(e) => setForm({ ...form, img_mob: e.target.value })}
              />
            </Field>
            <Field label="Position" htmlFor="banner-position" hint="Lower numbers show first.">
              <Input
                id="banner-position"
                type="number"
                min={0}
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
              />
            </Field>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={create.isPending}>
                Add banner
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
