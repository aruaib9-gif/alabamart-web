"use client";

import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { seller } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

export function StoreSettings() {
  const { user } = useAuth();
  const storeId = user?.store_id ?? "";

  const store = useQuery({
    queryKey: ["seller", "store", storeId],
    queryFn: () => seller.store(storeId),
    enabled: Boolean(storeId),
  });

  const [form, setForm] = React.useState({
    store_name: "",
    business_address: "",
    phone: "",
    description: "",
    logo_upload: "",
  });

  React.useEffect(() => {
    const s = store.data;
    if (!s) return;
    setForm({
      store_name: s.store_name ?? "",
      business_address: s.business_address ?? "",
      phone: s.phone ?? "",
      description: "",
      logo_upload: s.logo_upload ?? "",
    });
  }, [store.data]);

  const save = useMutation({
    mutationFn: () => seller.updateStore({ ...form, id: storeId }),
    onSuccess: () => toast.success("Store details updated"),
    onError: (e) =>
      toast.error("Could not save your store details", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  if (store.isPending) {
    return (
      <>
        <PageHeader title="Store settings" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <PageHeader
        title="Store settings"
        description="How your store appears to buyers on the marketplace."
        action={
          <Button type="submit" loading={save.isPending}>
            Save changes
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-sm font-bold text-fg">Store profile</h2>

            <Field label="Store name" required htmlFor="store_name">
              <Input
                id="store_name"
                required
                value={form.store_name}
                onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              />
            </Field>

            <Field label="Business address" htmlFor="business_address">
              <Input
                id="business_address"
                value={form.business_address}
                onChange={(e) => setForm({ ...form, business_address: e.target.value })}
              />
            </Field>

            <Field label="Contact phone" htmlFor="store_phone">
              <Input
                id="store_phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>

            <Field
              label="About your store"
              htmlFor="description"
              hint="Shown on your store page. Tell buyers what you specialise in."
            >
              <Textarea
                id="description"
                rows={5}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
          </CardContent>
        </Card>

        <aside className="space-y-5">
          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-sm font-bold text-fg">Store logo</h2>
              <Field label="Logo URL" htmlFor="logo">
                <Input
                  id="logo"
                  type="url"
                  value={form.logo_upload}
                  onChange={(e) => setForm({ ...form, logo_upload: e.target.value })}
                  placeholder="https://…"
                />
              </Field>
              {form.logo_upload && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={form.logo_upload}
                  alt="Store logo preview"
                  className="size-28 rounded-full border border-line object-cover"
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="mb-2 text-sm font-bold text-fg">Verification</h2>
              <p className="text-sm text-fg-muted">
                Business registration, bank details and payout accounts are verified by the
                Alaba Marketplace team. Contact support to update them.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}
