"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { admin } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import type {
  DistanceCharge,
  MarketplaceSettings,
  SubscriptionPlan,
  ValueCharge,
  WeightCharge,
} from "@/types/admin";
import { ConfirmDialog, ErrorNotice, Panel, toastError } from "./shared";

type Tab =
  | "general"
  | "contacts"
  | "business-types"
  | "states"
  | "countries"
  | "delivery"
  | "weight"
  | "plans"
  | "security";

const TABS: Array<{ value: Tab; label: string }> = [
  { value: "general", label: "General" },
  { value: "contacts", label: "Contacts" },
  { value: "business-types", label: "Business types" },
  { value: "states", label: "States" },
  { value: "countries", label: "Countries" },
  { value: "delivery", label: "Delivery charges" },
  { value: "weight", label: "Weight charges" },
  { value: "plans", label: "Subscription plans" },
  { value: "security", label: "Password" },
];

export function AdminSettingsView() {
  const [tab, setTab] = React.useState<Tab>("general");
  return (
    <>
      <PageHeader title="Settings" description="Marketplace configuration, delivery pricing and seller plans." />
      <div className="grid gap-5 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="Settings sections" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              aria-current={tab === t.value ? "page" : undefined}
              className={
                tab === t.value
                  ? "whitespace-nowrap rounded-md bg-brand-50 px-3 py-2 text-left text-sm font-semibold text-brand-700"
                  : "whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-fg-secondary hover:bg-surface hover:text-fg"
              }
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
          {tab === "general" && <GeneralSettings />}
          {tab === "contacts" && <ContactSettings />}
          {tab === "business-types" && (
            <NamedList
              title="Business types"
              description="Sellers pick these when they register a store."
              queryKey="business-types"
              load={admin.businessTypes}
              save={(v, id) => admin.saveBusinessType(v, id)}
              remove={admin.deleteBusinessType}
            />
          )}
          {tab === "states" && (
            <NamedList
              title="States & delivery zones"
              description="Delivery is priced per state. Lagos is split into zones whose description lists the areas each covers."
              queryKey="states"
              load={admin.states}
              save={(v, id) => admin.saveState(v, id)}
              remove={admin.deleteState}
            />
          )}
          {tab === "countries" && (
            <NamedList
              title="Countries"
              description="Countries available for addresses and weight-based delivery pricing."
              queryKey="countries"
              nameKey="country_name"
              load={admin.countries}
              save={(v, id) => admin.saveCountry({ country_name: v.name, description: v.description }, id)}
              remove={admin.deleteCountry}
            />
          )}
          {tab === "delivery" && <DeliveryCharges />}
          {tab === "weight" && <WeightCharges />}
          {tab === "plans" && <SubscriptionPlans />}
          {tab === "security" && <PasswordSettings />}
        </div>
      </div>
    </>
  );
}

// ───────────────────────────── General & contacts ────────────────────────────

function useSettings() {
  return useQuery({ queryKey: ["admin", "settings"], queryFn: () => admin.settings() });
}

function useSaveSettings(label: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<MarketplaceSettings> }) =>
      admin.updateSettings(id, payload),
    onSuccess: () => {
      toast.success(`${label} saved`);
      void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
    onError: toastError(`Could not save ${label.toLowerCase()}`),
  });
}

function GeneralSettings() {
  const { data, isPending, error } = useSettings();
  const save = useSaveSettings("Settings");
  const [form, setForm] = React.useState({ type: "multi", isLocation: "true", radius: "0", currency: "NGN" });
  React.useEffect(() => {
    if (data)
      setForm({
        type: data.type ?? "multi",
        isLocation: data.isLocation ? "true" : "false",
        radius: String(data.radius ?? 0),
        currency: data.currency ?? "NGN",
      });
  }, [data]);

  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (error || !data) return <ErrorNotice error={error} title="Could not load settings" />;

  return (
    <Panel title="General">
      <form
        className="grid max-w-2xl gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({
            id: data.id,
            payload: {
              type: form.type,
              isLocation: form.isLocation === "true",
              radius: Number(form.radius) || 0,
              currency: form.currency,
            },
          });
        }}
      >
        <Field label="Marketplace type" htmlFor="st-type" hint="Multi-store lets many sellers list products.">
          <Select id="st-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="multi">Multi-store</option>
            <option value="single">Single vendor</option>
          </Select>
        </Field>
        <Field label="Location-based browsing" htmlFor="st-loc" hint="Show buyers stores near them.">
          <Select id="st-loc" value={form.isLocation} onChange={(e) => setForm({ ...form, isLocation: e.target.value })}>
            <option value="true">On</option>
            <option value="false">Off</option>
          </Select>
        </Field>
        <Field label="Search radius" htmlFor="st-radius" hint="In metres, when location browsing is on.">
          <Input id="st-radius" type="number" min={0} value={form.radius} onChange={(e) => setForm({ ...form, radius: e.target.value })} />
        </Field>
        <Field label="Currency" htmlFor="st-cur">
          <Select id="st-cur" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
            <option value="NGN">NGN — Nigerian naira</option>
            <option value="USD">USD — US dollar</option>
            <option value="GHS">GHS — Ghanaian cedi</option>
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" loading={save.isPending}>
            Save settings
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function ContactSettings() {
  const { data, isPending, error } = useSettings();
  const save = useSaveSettings("Contacts");
  const [form, setForm] = React.useState({ adminEmail: "", supportInfoEmail: "", contactEmail: "", contactNumber: "", address: "" });
  React.useEffect(() => {
    if (data)
      setForm({
        adminEmail: data.adminEmail ?? "",
        supportInfoEmail: data.supportInfoEmail ?? "",
        contactEmail: data.contactEmail ?? "",
        contactNumber: data.contactNumber ?? "",
        address: data.address ?? "",
      });
  }, [data]);

  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (error || !data) return <ErrorNotice error={error} title="Could not load settings" />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <Panel title="Contacts">
      <form
        className="grid max-w-2xl gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ id: data.id, payload: form });
        }}
      >
        <Field label="Admin email" required htmlFor="ct-admin" hint="Receives order and approval notifications.">
          <Input id="ct-admin" type="email" required value={form.adminEmail} onChange={set("adminEmail")} />
        </Field>
        <Field label="Support email" required htmlFor="ct-support">
          <Input id="ct-support" type="email" required value={form.supportInfoEmail} onChange={set("supportInfoEmail")} />
        </Field>
        <Field label="Public contact email" required htmlFor="ct-contact">
          <Input id="ct-contact" type="email" required value={form.contactEmail} onChange={set("contactEmail")} />
        </Field>
        <Field label="Contact phone" required htmlFor="ct-phone">
          <Input id="ct-phone" type="tel" required value={form.contactNumber} onChange={set("contactNumber")} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Business address" required htmlFor="ct-addr">
            <Textarea id="ct-addr" rows={2} required value={form.address} onChange={set("address")} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={save.isPending}>
            Save contacts
          </Button>
        </div>
      </form>
    </Panel>
  );
}

// ───────────────────────── Business types, states, countries ─────────────────

interface NamedRow {
  id: string;
  description?: string | null;
}

function NamedList<T extends NamedRow>({
  title,
  description,
  queryKey,
  nameKey = "name",
  load,
  save,
  remove,
}: {
  title: string;
  description: string;
  queryKey: string;
  nameKey?: string;
  load: () => Promise<T[]>;
  save: (values: { name: string; description: string }, id?: string) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<T | null>(null);
  const [deleting, setDeleting] = React.useState<T | null>(null);
  const [form, setForm] = React.useState({ name: "", description: "" });

  const { data, isPending, error } = useQuery({ queryKey: ["admin", queryKey], queryFn: load });
  const nameOf = (r: T) => String((r as unknown as Record<string, unknown>)[nameKey] ?? "");
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", queryKey] });

  const saveM = useMutation({
    mutationFn: () => save({ name: form.name.trim(), description: form.description.trim() }, editing?.id),
    onSuccess: () => {
      toast.success(editing ? "Saved" : "Added");
      setOpen(false);
      invalidate();
    },
    onError: toastError("Could not save"),
  });
  const removeM = useMutation({
    mutationFn: (id: string) => remove(id),
    onSuccess: () => {
      toast.success("Deleted");
      setDeleting(null);
      invalidate();
    },
    onError: toastError("Could not delete"),
  });

  const columns: Column<T>[] = [
    { key: "name", header: "Name", cell: (r) => <span className="font-medium">{nameOf(r)}</span> },
    {
      key: "description",
      header: "Description",
      cell: (r) => <span className="line-clamp-2 max-w-lg text-fg-muted">{r.description || "—"}</span>,
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${nameOf(r)}`}
            onClick={() => {
              setEditing(r);
              setForm({ name: nameOf(r), description: r.description ?? "" });
              setOpen(true);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${nameOf(r)}`}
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
    <Panel
      title={title}
      bodyClassName="p-0"
      action={
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setForm({ name: "", description: "" });
            setOpen(true);
          }}
        >
          <Plus className="size-4" /> Add
        </Button>
      }
    >
      <p className="border-b border-line px-4 py-3 text-sm text-fg-muted">{description}</p>
      <div className="p-4">
        {error ? (
          <ErrorNotice error={error} />
        ) : (
          <DataTable columns={columns} rows={data ?? []} rowKey={(r) => r.id} loading={isPending} emptyTitle="Nothing added yet" />
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? `Edit ${nameOf(editing)}` : `Add to ${title.toLowerCase()}`}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveM.mutate();
            }}
          >
            <Field label="Name" required htmlFor={`${queryKey}-name`}>
              <Input id={`${queryKey}-name`} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Description" required htmlFor={`${queryKey}-desc`}>
              <Textarea
                id={`${queryKey}-desc`}
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saveM.isPending}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting ? nameOf(deleting) : ""}?`}
        description="Records that reference it may stop resolving."
        confirmLabel="Delete"
        loading={removeM.isPending}
        onConfirm={() => deleting && removeM.mutate(deleting.id)}
      />
    </Panel>
  );
}

// ───────────────────────────────── Delivery slabs ────────────────────────────

const OPERATORS = ["<", "<=", ">", ">=", "=="];

interface Slab {
  key: string;
  id?: string;
  threshold: string;
  operator: string;
  charge: string;
}

function toSlabs<T extends { id?: string; charge: number }>(rows: T[] | undefined, threshold: keyof T, op: keyof T): Slab[] {
  return (rows ?? []).map((r) => ({
    key: String(r.id ?? Math.random()),
    id: r.id,
    threshold: String(r[threshold] ?? ""),
    operator: String(r[op] ?? "<="),
    charge: String(r.charge ?? ""),
  }));
}

function DeliveryCharges() {
  const queryClient = useQueryClient();
  const value = useQuery({ queryKey: ["admin", "value-charges"], queryFn: () => admin.valueCharges() });
  const distance = useQuery({ queryKey: ["admin", "distance-charges"], queryFn: () => admin.distanceCharges() });

  const saveValue = useMutation({
    mutationFn: (slabs: Slab[]) =>
      admin.saveValueCharges(
        slabs.map<ValueCharge>((s) => ({
          ...(s.id ? { id: s.id } : {}),
          amount: Number(s.threshold) || 0,
          comparisonOperator: s.operator,
          charge: Number(s.charge) || 0,
        })),
      ),
    onSuccess: () => {
      toast.success("Order-value charges saved");
      void queryClient.invalidateQueries({ queryKey: ["admin", "value-charges"] });
    },
    onError: toastError("Could not save order-value charges"),
  });
  const saveDistance = useMutation({
    mutationFn: (slabs: Slab[]) =>
      admin.saveDistanceCharges(
        slabs.map<DistanceCharge>((s) => ({
          ...(s.id ? { id: s.id } : {}),
          distance: Number(s.threshold) || 0,
          operator: s.operator,
          charge: Number(s.charge) || 0,
        })),
      ),
    onSuccess: () => {
      toast.success("Distance charges saved");
      void queryClient.invalidateQueries({ queryKey: ["admin", "distance-charges"] });
    },
    onError: toastError("Could not save distance charges"),
  });

  return (
    <div className="space-y-5">
      <SlabEditor
        title="By order value"
        description="Charge added when the basket total meets a condition, e.g. ≥ ₦0 → ₦50."
        thresholdLabel="Order value (₦)"
        loading={value.isPending}
        error={value.error}
        initial={toSlabs(value.data, "amount", "comparisonOperator")}
        saving={saveValue.isPending}
        onSave={(s) => saveValue.mutate(s)}
      />
      <SlabEditor
        title="By distance"
        description="Charge added by delivery distance from the store, in kilometres."
        thresholdLabel="Distance (km)"
        loading={distance.isPending}
        error={distance.error}
        initial={toSlabs(distance.data, "distance", "operator")}
        saving={saveDistance.isPending}
        onSave={(s) => saveDistance.mutate(s)}
      />
    </div>
  );
}

/**
 * Rows of "threshold, operator, charge". Saving sends the whole set: the
 * backend updates rows with an id, creates the rest and deletes any missing.
 */
function SlabEditor({
  title,
  description,
  thresholdLabel,
  loading,
  error,
  initial,
  saving,
  onSave,
}: {
  title: string;
  description: string;
  thresholdLabel: string;
  loading: boolean;
  error: unknown;
  initial: Slab[];
  saving: boolean;
  onSave: (slabs: Slab[]) => void;
}) {
  const [slabs, setSlabs] = React.useState<Slab[]>([]);
  const signature = JSON.stringify(initial.map((s) => [s.id, s.threshold, s.operator, s.charge]));
  React.useEffect(() => {
    setSlabs(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the server data changes
  }, [signature]);

  const update = (key: string, patch: Partial<Slab>) =>
    setSlabs((s) => s.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  return (
    <Panel title={title}>
      <p className="mb-4 text-sm text-fg-muted">{description}</p>
      {loading ? (
        <Skeleton className="h-24 w-full" />
      ) : error ? (
        <ErrorNotice error={error} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(slabs);
          }}
        >
          <div className="space-y-2">
            <div className="hidden grid-cols-[1fr_7rem_1fr_2.5rem] gap-2 text-xs font-medium uppercase tracking-wide text-fg-muted sm:grid">
              <span>{thresholdLabel}</span>
              <span>Condition</span>
              <span>Charge (₦)</span>
              <span />
            </div>
            {slabs.map((s) => (
              <div key={s.key} className="grid grid-cols-[1fr_6rem_1fr_2.5rem] gap-2 sm:grid-cols-[1fr_7rem_1fr_2.5rem]">
                <Input type="number" min={0} step="0.01" required aria-label={thresholdLabel} value={s.threshold} onChange={(e) => update(s.key, { threshold: e.target.value })} />
                <Select aria-label="Condition" value={s.operator} onChange={(e) => update(s.key, { operator: e.target.value })}>
                  {OPERATORS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
                <Input type="number" min={0} step="0.01" required aria-label="Charge" value={s.charge} onChange={(e) => update(s.key, { charge: e.target.value })} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove slab"
                  className="text-(--color-danger)"
                  onClick={() => setSlabs((all) => all.filter((x) => x.key !== s.key))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            {slabs.length === 0 && <p className="text-sm text-fg-muted">No slabs — no charge is added.</p>}
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setSlabs((s) => [...s, { key: Math.random().toString(36).slice(2), threshold: "", operator: "<=", charge: "" }])
              }
            >
              <Plus className="size-4" /> Add slab
            </Button>
            <Button type="submit" loading={saving}>
              Save
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}

// ───────────────────────────────── Weight charges ────────────────────────────

function WeightCharges() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<WeightCharge | null>(null);
  const [deleting, setDeleting] = React.useState<WeightCharge | null>(null);
  const [scope, setScope] = React.useState<"state" | "country">("state");
  const [form, setForm] = React.useState({ place: "", min: "", max: "", charge: "" });

  const list = useQuery({
    queryKey: ["admin", "weight-charges", page],
    queryFn: () => admin.weightCharges({ page, take: 20 }),
    placeholderData: keepPreviousData,
  });
  const states = useQuery({ queryKey: ["admin", "states"], queryFn: admin.states });
  const countries = useQuery({ queryKey: ["admin", "countries"], queryFn: admin.countries });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "weight-charges"] });
  const save = useMutation({
    mutationFn: () =>
      admin.saveWeightCharge(
        {
          min_weight: Number(form.min),
          max_weight: Number(form.max),
          delivery_charge: Number(form.charge),
          ...(scope === "state" ? { state_id: form.place } : { country_id: form.place }),
        },
        editing?.id,
      ),
    onSuccess: () => {
      toast.success(editing ? "Charge updated" : "Charge added");
      setOpen(false);
      invalidate();
    },
    onError: toastError("Could not save the charge"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => admin.deleteWeightCharge(id),
    onSuccess: () => {
      toast.success("Charge deleted");
      setDeleting(null);
      invalidate();
    },
    onError: toastError("Could not delete the charge"),
  });

  function openForm(row?: WeightCharge) {
    setEditing(row ?? null);
    const byCountry = !!row?.country_id && !row?.state_id;
    setScope(byCountry ? "country" : "state");
    setForm({
      place: String((byCountry ? row?.country_id : row?.state_id) ?? ""),
      min: row ? String(row.min_weight) : "",
      max: row ? String(row.max_weight) : "",
      charge: row ? String(row.delivery_charge) : "",
    });
    setOpen(true);
  }

  const columns: Column<WeightCharge>[] = [
    {
      key: "place",
      header: "Applies to",
      cell: (r) => (
        <span className="flex items-center gap-2">
          <Badge variant="outline">{r.state_id ? "State" : "Country"}</Badge>
          <span className="font-medium">{r.stateDetails?.name ?? r.countryDetails?.country_name ?? "—"}</span>
        </span>
      ),
    },
    { key: "weight", header: "Weight (kg)", cell: (r) => `${r.min_weight} – ${r.max_weight}` },
    { key: "charge", header: "Charge", cell: (r) => <span className="font-semibold">{formatPrice(r.delivery_charge)}</span> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Edit charge" onClick={() => openForm(r)}>
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Delete charge" className="text-(--color-danger)" onClick={() => setDeleting(r)}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Panel
      title="Weight-based delivery charges"
      bodyClassName="p-0"
      action={
        <Button size="sm" onClick={() => openForm()}>
          <Plus className="size-4" /> Add charge
        </Button>
      }
    >
      <p className="border-b border-line px-4 py-3 text-sm text-fg-muted">
        Checkout quotes delivery from these bands: the parcel weight and the buyer&apos;s state (or country) pick the charge.
      </p>
      <div className="p-4">
        {list.error ? (
          <ErrorNotice error={list.error} />
        ) : (
          <DataTable columns={columns} rows={list.data?.items ?? []} rowKey={(r) => r.id} loading={list.isPending} emptyTitle="No weight charges" />
        )}
        {list.data && list.data.totalPages > 1 && (
          <Pagination page={page} totalPages={list.data.totalPages} onChange={setPage} className="mt-6" />
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit weight charge" : "Add weight charge"}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (Number(form.max) < Number(form.min)) {
                toast.error("Maximum weight must be at least the minimum");
                return;
              }
              save.mutate();
            }}
          >
            <Field label="Applies to" htmlFor="wc-scope">
              <Select
                id="wc-scope"
                value={scope}
                onChange={(e) => {
                  setScope(e.target.value as "state" | "country");
                  setForm({ ...form, place: "" });
                }}
              >
                <option value="state">A state or delivery zone</option>
                <option value="country">A whole country</option>
              </Select>
            </Field>
            <Field label={scope === "state" ? "State" : "Country"} required htmlFor="wc-place">
              <Select id="wc-place" required value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })}>
                <option value="">Choose…</option>
                {scope === "state"
                  ? (states.data ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))
                  : (countries.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.country_name}
                      </option>
                    ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Min weight (kg)" required htmlFor="wc-min">
                <Input id="wc-min" type="number" min={0} step="0.01" required value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} />
              </Field>
              <Field label="Max weight (kg)" required htmlFor="wc-max">
                <Input id="wc-max" type="number" min={0} step="0.01" required value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} />
              </Field>
              <Field label="Charge (₦)" required htmlFor="wc-charge">
                <Input id="wc-charge" type="number" min={0} step="0.01" required value={form.charge} onChange={(e) => setForm({ ...form, charge: e.target.value })} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this weight charge?"
        description="Checkout will no longer quote delivery for this band."
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </Panel>
  );
}

// ─────────────────────────────── Subscription plans ──────────────────────────

const POSITIONS: Record<number, string> = {
  0: "Not featured",
  1: "Platinum",
  2: "Gold",
  3: "Silver",
  4: "Discounted deals",
};

const blankPlan = { name: "", min: "1", max: "10", days: "30", price: "", position: "0", active: true };

function SubscriptionPlans() {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SubscriptionPlan | null>(null);
  const [deleting, setDeleting] = React.useState<SubscriptionPlan | null>(null);
  const [form, setForm] = React.useState(blankPlan);

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "subscription-plans"],
    queryFn: () => admin.subscriptionPlans({ take: 100 }),
  });
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "subscription-plans"] });

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(),
        min_products: Number(form.min),
        max_products: Number(form.max),
        duration_days: Number(form.days),
        price: Number(form.price),
        featured_position: Number(form.position),
        is_active: form.active,
      };
      return editing
        ? admin.updateSubscriptionPlan({ id: Number(editing.id), ...payload })
        : admin.createSubscriptionPlan(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Plan updated" : "Plan created");
      setOpen(false);
      invalidate();
    },
    onError: toastError("Could not save the plan"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => admin.deleteSubscriptionPlan(id),
    onSuccess: () => {
      toast.success("Plan deleted");
      setDeleting(null);
      invalidate();
    },
    onError: toastError("Could not delete the plan"),
  });

  function openForm(p?: SubscriptionPlan) {
    setEditing(p ?? null);
    setForm(
      p
        ? {
            name: p.name,
            min: String(p.min_products),
            max: String(p.max_products),
            days: String(p.duration_days),
            price: String(Number(p.price)),
            position: String(p.featured_position ?? 0),
            active: p.is_active,
          }
        : blankPlan,
    );
    setOpen(true);
  }

  const plans = data?.items ?? [];
  // Two active plans claiming one home-page section is a misconfiguration the
  // storefront cannot resolve; call it out.
  const clashes = new Set(
    Object.entries(
      plans
        .filter((p) => p.is_active && p.featured_position)
        .reduce<Record<number, number>>((m, p) => ({ ...m, [p.featured_position]: (m[p.featured_position] ?? 0) + 1 }), {}),
    )
      .filter(([, n]) => n > 1)
      .map(([pos]) => Number(pos)),
  );

  const columns: Column<SubscriptionPlan>[] = [
    { key: "name", header: "Plan", cell: (p) => <span className="font-medium">{p.name}</span> },
    {
      key: "section",
      header: "Home-page section",
      cell: (p) => (
        <span className="flex items-center gap-2">
          {POSITIONS[p.featured_position] ?? `Position ${p.featured_position}`}
          {clashes.has(p.featured_position) && p.is_active && <Badge variant="danger">Shared</Badge>}
        </span>
      ),
    },
    { key: "products", header: "Products", cell: (p) => `${p.min_products}–${p.max_products}` },
    { key: "days", header: "Duration", cell: (p) => `${p.duration_days} days` },
    { key: "price", header: "Price", cell: (p) => <span className="font-semibold">{formatPrice(Number(p.price))}</span> },
    { key: "active", header: "Status", cell: (p) => <Badge variant={p.is_active ? "success" : "neutral"}>{p.is_active ? "Active" : "Inactive"}</Badge> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (p) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.name}`} onClick={() => openForm(p)}>
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.name}`} className="text-(--color-danger)" onClick={() => setDeleting(p)}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Panel
      title="Subscription plans"
      bodyClassName="p-0"
      action={
        <Button size="sm" onClick={() => openForm()}>
          <Plus className="size-4" /> New plan
        </Button>
      }
    >
      <p className="border-b border-line px-4 py-3 text-sm text-fg-muted">
        Sellers buy these to boost products. The home-page section decides where boosted products appear: Platinum,
        Gold, Silver or Discounted deals.
      </p>
      {clashes.size > 0 && (
        <p className="border-b border-line bg-(--color-danger-soft) px-4 py-2 text-sm text-(--color-danger)">
          More than one active plan feeds the same home-page section. Give each plan its own section.
        </p>
      )}
      <div className="p-4">
        {error ? (
          <ErrorNotice error={error} />
        ) : (
          <DataTable columns={columns} rows={plans} rowKey={(p) => p.id} loading={isPending} emptyTitle="No plans" />
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? `Edit ${editing.name}` : "New plan"}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (Number(form.max) < Number(form.min)) {
                toast.error("Maximum products must be at least the minimum");
                return;
              }
              save.mutate();
            }}
          >
            <Field label="Name" required htmlFor="pl-name">
              <Input id="pl-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Home-page section" htmlFor="pl-pos">
              <Select id="pl-pos" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
                {Object.entries(POSITIONS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Min products" required htmlFor="pl-min">
                <Input id="pl-min" type="number" min={1} required value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} />
              </Field>
              <Field label="Max products" required htmlFor="pl-max">
                <Input id="pl-max" type="number" min={1} required value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} />
              </Field>
              <Field label="Duration (days)" required htmlFor="pl-days">
                <Input id="pl-days" type="number" min={1} required value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
              </Field>
              <Field label="Price (₦)" required htmlFor="pl-price">
                <Input id="pl-price" type="number" min={0} step="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-fg">
              <input type="checkbox" className="size-4 accent-brand-500" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Available to sellers
            </label>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                Save plan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "plan"}?`}
        description="Sellers can no longer buy it. Existing boosts keep running."
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </Panel>
  );
}

// ──────────────────────────────────── Password ───────────────────────────────

function PasswordSettings() {
  const [form, setForm] = React.useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const change = useMutation({
    mutationFn: () => admin.changePassword(form),
    onSuccess: () => {
      toast.success("Password changed");
      setForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    },
    onError: toastError("Could not change your password"),
  });
  const mismatch = form.confirmPassword.length > 0 && form.confirmPassword !== form.newPassword;
  return (
    <Panel title="Change password">
      <form
        className="max-w-sm space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (mismatch) return;
          change.mutate();
        }}
      >
        <Field label="Current password" required htmlFor="pw-old">
          <Input id="pw-old" type="password" autoComplete="current-password" required value={form.oldPassword} onChange={(e) => setForm({ ...form, oldPassword: e.target.value })} />
        </Field>
        <Field label="New password" required htmlFor="pw-new" hint="At least 8 characters.">
          <Input id="pw-new" type="password" autoComplete="new-password" minLength={8} required value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
        </Field>
        <Field label="Confirm new password" required htmlFor="pw-confirm" error={mismatch ? "Passwords do not match" : undefined}>
          <Input id="pw-confirm" type="password" autoComplete="new-password" required invalid={mismatch} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
        </Field>
        <Button type="submit" loading={change.isPending} disabled={mismatch}>
          Change password
        </Button>
      </form>
    </Panel>
  );
}
