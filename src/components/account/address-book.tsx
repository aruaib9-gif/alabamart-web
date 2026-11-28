"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { account } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import type { Address } from "@/types/domain";

const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT - Abuja", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];

const blank = { name: "", phone: "", address: "", city: "", state: "Lagos" };

export function AddressBook() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState<Address | null>(null);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(blank);

  const userId = user?.id ?? "";

  const addresses = useQuery({
    queryKey: ["account", "addresses", userId],
    queryFn: () => account.addresses(userId),
    enabled: Boolean(userId),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["account", "addresses"] });

  const save = useMutation({
    mutationFn: () =>
      editing
        ? account.updateAddress(editing.id, form)
        : account.createAddress({ ...form, country: "Nigeria" }),
    onSuccess: () => {
      toast.success(editing ? "Address updated" : "Address added");
      setOpen(false);
      setEditing(null);
      setForm(blank);
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not save the address", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const remove = useMutation({
    mutationFn: (id: string | number) => account.deleteAddress(id),
    onSuccess: () => {
      toast.success("Address removed");
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not remove the address", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const makeDefault = useMutation({
    mutationFn: (id: string | number) => account.setDefaultAddress(id),
    onSuccess: () => {
      toast.success("Default address updated");
      void invalidate();
    },
  });

  function openNew() {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(address: Address) {
    setEditing(address);
    setForm({
      name: address.name ?? "",
      phone: address.phone ?? "",
      address: address.address ?? "",
      city: address.city ?? "",
      state: address.state ?? "Lagos",
    });
    setOpen(true);
  }

  const list = addresses.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-fg">Address book</h1>
        <Button size="sm" onClick={openNew}>
          Add address
        </Button>
      </div>

      {addresses.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-lg" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          description="Add a delivery address to check out faster next time."
          action={<Button onClick={openNew}>Add your first address</Button>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((address) => (
            <li key={String(address.id)}>
              <Card className="h-full">
                <CardContent className="flex h-full flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-fg">{address.name}</p>
                    {address.is_default && (
                      <Badge variant="soft">
                        <Star className="size-3" /> Default
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-fg-secondary">{address.address}</p>
                  <p className="text-sm text-fg-muted">
                    {[address.city, address.state].filter(Boolean).join(", ")}
                  </p>
                  <p className="text-sm text-fg-muted">{address.phone}</p>

                  <div className="mt-auto flex flex-wrap gap-2 pt-3">
                    <Button variant="outline" size="sm" onClick={() => openEdit(address)}>
                      <Pencil className="size-3.5" /> Edit
                    </Button>
                    {!address.is_default && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => makeDefault.mutate(address.id)}
                      >
                        Set as default
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-(--color-danger)"
                      onClick={() => remove.mutate(address.id)}
                    >
                      <Trash2 className="size-3.5" /> Remove
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit address" : "Add a new address"}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
            className="space-y-4"
          >
            <Field label="Full name" required htmlFor="addr-name">
              <Input
                id="addr-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Phone number" required htmlFor="addr-phone">
              <Input
                id="addr-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
            <Field label="Street address" required htmlFor="addr-street">
              <Input
                id="addr-street"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="City" required htmlFor="addr-city">
                <Input
                  id="addr-city"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </Field>
              <Field label="State" required htmlFor="addr-state">
                <Select
                  id="addr-state"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                >
                  {STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                {editing ? "Save changes" : "Add address"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
