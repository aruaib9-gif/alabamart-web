"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, LocateFixed, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { geo, onboarding } from "@/lib/api";
import type { StoreApplication } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { DocumentField, PhoneField, StepProgress, isValidEmail, isValidPhone } from "./fields";

const STEPS = ["Account", "Business", "Payout", "Identity", "Review"];

const ID_TYPES = [
  { value: "NIN", label: "National ID (NIN)" },
  { value: "Passport", label: "International passport" },
  // Spelled as the backend and existing records have it.
  { value: "Driving Liscence", label: "Driver's licence" },
];

interface Draft {
  first_name: string;
  last_name: string;
  email: string;
  code: string;
  phone: string;
  password: string;
  confirm: string;
  store_name: string;
  business_address: string;
  business_types: string[];
  trn_number: string;
  trade_lisc_no: string;
  lat: string;
  long: string;
  settlement_bank: string;
  account_number: string;
  account_name: string;
  seller_name: string;
  seller_country: string;
  id_type: string;
  id_issue_country: string;
  id_proof: string;
  trn_upload: string;
  agree: boolean;
}

const empty: Draft = {
  first_name: "",
  last_name: "",
  email: "",
  code: "+234",
  phone: "",
  password: "",
  confirm: "",
  store_name: "",
  business_address: "",
  business_types: [],
  trn_number: "",
  trade_lisc_no: "",
  lat: "",
  long: "",
  settlement_bank: "",
  account_number: "",
  account_name: "",
  seller_name: "",
  seller_country: "Nigeria",
  id_type: "NIN",
  id_issue_country: "Nigeria",
  id_proof: "",
  trn_upload: "",
  agree: false,
};

type Errors = Partial<Record<keyof Draft, string>>;

/**
 * The corporate store application: account, business, payout bank, identity
 * documents, review. Submitting creates a pending store that an admin
 * approves from Seller requests.
 */
export function StoreApplicationForm() {
  const { user, isAuthenticated, hydrated, isSeller } = useAuth();
  const [step, setStep] = React.useState(0);
  const [d, setD] = React.useState<Draft>(empty);
  const [errors, setErrors] = React.useState<Errors>({});
  const [checking, setChecking] = React.useState(false);
  const topRef = React.useRef<HTMLDivElement>(null);

  // A signed-in buyer becoming a seller keeps their account details.
  React.useEffect(() => {
    if (!hydrated || !user) return;
    setD((x) => ({
      ...x,
      first_name: x.first_name || user.first_name || "",
      last_name: x.last_name || user.last_name || "",
      email: x.email || user.email || "",
      phone: x.phone || String(user.phone ?? "").replace(/\D/g, ""),
      code: user.countrycode || user.code || x.code,
    }));
  }, [hydrated, user]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const types = useQuery({ queryKey: ["onboarding", "business-types"], queryFn: onboarding.businessTypes });
  const banks = useQuery({ queryKey: ["onboarding", "banks"], queryFn: onboarding.banks, staleTime: Infinity });
  const countries = useQuery({ queryKey: ["geo", "countries"], queryFn: geo.countries });

  // Resolve the account name as soon as a full 10-digit number and bank are in.
  const acct = useDebounce(d.account_number, 400);
  const resolve = useQuery({
    queryKey: ["onboarding", "resolve", d.settlement_bank, acct],
    queryFn: () => onboarding.resolveAccount(acct, d.settlement_bank),
    enabled: acct.length === 10 && !!d.settlement_bank,
    retry: false,
    staleTime: Infinity,
  });
  React.useEffect(() => {
    const name = resolve.data?.account_name ?? "";
    setD((x) => (x.account_name === name ? x : { ...x, account_name: name }));
  }, [resolve.data]);

  const submit = useMutation({
    mutationFn: () => {
      const payload: StoreApplication = {
        first_name: d.first_name.trim(),
        last_name: d.last_name.trim(),
        name: `${d.first_name.trim()} ${d.last_name.trim()}`,
        email: d.email.trim(),
        code: d.code,
        phone: d.phone,
        ...(isAuthenticated ? {} : { password: d.password }),
        store_name: d.store_name.trim(),
        business_address: d.business_address.trim(),
        business_location: d.business_address.trim(),
        business_types: d.business_types,
        trn_number: d.trn_number.trim(),
        trade_lisc_no: d.trade_lisc_no.trim(),
        settlement_bank: d.settlement_bank,
        account_number: d.account_number,
        account_name_or_code: d.account_name,
        settlement_account_number: d.account_number,
        settlement_account_name: d.account_name,
        ...(d.lat && d.long ? { lat: Number(d.lat), long: Number(d.long) } : {}),
        seller_name: d.seller_name.trim(),
        seller_country: d.seller_country,
        id_issue_country: d.id_issue_country,
        id_type: d.id_type,
        id_proof: d.id_proof,
        trn_upload: d.trn_upload,
        logo_upload: "",
        status: "pending",
        ...(isAuthenticated && user ? { userId: (user as { _id?: string | number })._id ?? user.id } : {}),
      };
      return isAuthenticated
        ? onboarding.createStoreForExistingUser(payload)
        : onboarding.createStore(payload);
    },
    onError: (e) =>
      toast.error("We couldn't submit your application", {
        description: e instanceof Error ? e.message : "Please try again.",
      }),
  });

  function validate(s: number): Errors {
    const e: Errors = {};
    if (s === 0) {
      if (!d.first_name.trim()) e.first_name = "Enter your first name";
      if (!d.last_name.trim()) e.last_name = "Enter your last name";
      if (!isValidEmail(d.email)) e.email = "Enter a valid email address";
      if (!isValidPhone(d.phone)) e.phone = "Enter a valid phone number";
      if (!isAuthenticated) {
        if (d.password.length < 8) e.password = "Use at least 8 characters";
        else if (d.password.length > 20) e.password = "Use 20 characters or fewer";
        if (d.confirm !== d.password) e.confirm = "Passwords do not match";
      }
    }
    if (s === 1) {
      if (!d.store_name.trim()) e.store_name = "Enter your store name";
      if (!d.business_address.trim()) e.business_address = "Enter where your business is";
      if (d.business_types.length === 0) e.business_types = "Pick at least one";
      if (!d.trn_number.trim()) e.trn_number = "Enter your registration number";
      if (!d.trade_lisc_no.trim()) e.trade_lisc_no = "Enter your membership number";
    }
    if (s === 2) {
      if (!d.settlement_bank) e.settlement_bank = "Choose your bank";
      if (!/^\d{10}$/.test(d.account_number)) e.account_number = "Account numbers are 10 digits";
      else if (!d.account_name) e.account_number = "We couldn't verify this account yet";
    }
    if (s === 3) {
      if (!d.seller_name.trim()) e.seller_name = "Enter your name as it appears on your ID";
      if (!d.id_proof) e.id_proof = "Add your ID document";
      if (!d.trn_upload) e.trn_upload = "Add your registration certificate";
    }
    if (s === 4 && !d.agree) e.agree = "Please accept the seller terms";
    return e;
  }

  async function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (step === 0 && !isAuthenticated) {
      setChecking(true);
      try {
        const taken = await onboarding.takenField(d.email.trim(), d.phone);
        if (taken === "email") return setErrors({ email: "This email already has an account — sign in first, then apply" });
        if (taken === "phone") return setErrors({ phone: "This phone number is already registered" });
        if (taken === "other") return setErrors({ email: "These details are already registered — try signing in" });
      } catch {
        toast.error("We couldn't check your details. Please try again.");
        return;
      } finally {
        setChecking(false);
      }
    }
    if (step === STEPS.length - 1) return submit.mutate();
    setStep(step + 1);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (hydrated && isSeller && !submit.isSuccess && (user as { store_id?: unknown } | null)?.store_id) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <h2 className="text-xl font-bold text-fg">You already have a store</h2>
        <p className="mt-2 text-fg-secondary">Manage your products, orders and payouts from the seller centre.</p>
        <Button asChild className="mt-6">
          <Link href="/seller">Open seller centre</Link>
        </Button>
      </Card>
    );
  }

  if (submit.isSuccess) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <PartyPopper className="mx-auto size-10 text-brand-500" />
        <h1 className="mt-4 text-2xl font-bold text-fg">Application received</h1>
        <p className="mt-2 text-fg-secondary">
          Thanks, {d.first_name}. Our team reviews new stores within 1–2 working days and will email{" "}
          <span className="font-medium text-fg">{d.email}</span> when <span className="font-medium text-fg">{d.store_name}</span>{" "}
          is approved — or if we need anything else.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {isAuthenticated ? (
            <Button asChild>
              <Link href="/seller">Open seller centre</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href="/login?next=/seller">Sign in</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/">Back to shopping</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const bankName = banks.data?.find((b) => b.code === d.settlement_bank)?.name;

  return (
    <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-24">
      <StepProgress steps={STEPS} current={step} />
      <Card className="p-5 sm:p-6">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void next();
          }}
          className="space-y-4"
        >
          {step === 0 && (
            <>
              <StepTitle title="Your account" intro={isAuthenticated ? "We'll attach the store to the account you're signed in with." : "You'll use these details to sign in to the seller centre."} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name" required error={errors.first_name} htmlFor="first_name">
                  <Input id="first_name" autoComplete="given-name" maxLength={50} value={d.first_name} onChange={(e) => set("first_name", e.target.value)} />
                </Field>
                <Field label="Last name" required error={errors.last_name} htmlFor="last_name">
                  <Input id="last_name" autoComplete="family-name" maxLength={50} value={d.last_name} onChange={(e) => set("last_name", e.target.value)} />
                </Field>
              </div>
              <Field label="Email address" required error={errors.email} htmlFor="email">
                <Input id="email" type="email" autoComplete="email" maxLength={100} disabled={isAuthenticated} value={d.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
              <PhoneField code={d.code} phone={d.phone} onCode={(v) => set("code", v)} onPhone={(v) => set("phone", v)} error={errors.phone} />
              {!isAuthenticated && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Password" required error={errors.password} hint="8–20 characters." htmlFor="password">
                    <Input id="password" type="password" autoComplete="new-password" value={d.password} onChange={(e) => set("password", e.target.value)} />
                  </Field>
                  <Field label="Confirm password" required error={errors.confirm} htmlFor="confirm">
                    <Input id="confirm" type="password" autoComplete="new-password" value={d.confirm} onChange={(e) => set("confirm", e.target.value)} />
                  </Field>
                </div>
              )}
              {!isAuthenticated && hydrated && (
                <p className="text-sm text-fg-muted">
                  Already shop with us?{" "}
                  <Link href="/login?next=/sell/store" className="font-medium text-brand-600 hover:underline">
                    Sign in
                  </Link>{" "}
                  and apply with that account.
                </p>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <StepTitle title="Your business" intro="Tell buyers who they're buying from." />
              <Field label="Store name" required error={errors.store_name} hint="Shown on your storefront and every product." htmlFor="store_name">
                <Input id="store_name" maxLength={50} value={d.store_name} onChange={(e) => set("store_name", e.target.value)} />
              </Field>
              <Field label="Business address" required error={errors.business_address} hint="e.g. Shop B12, Electronics Line, Alaba International Market, Ojo, Lagos" htmlFor="business_address">
                <Input id="business_address" autoComplete="street-address" maxLength={200} value={d.business_address} onChange={(e) => set("business_address", e.target.value)} />
              </Field>
              <LocationButton
                lat={d.lat}
                long={d.long}
                onLocate={(lat, long) => setD((x) => ({ ...x, lat, long }))}
              />
              <Field label="What do you sell?" required error={errors.business_types}>
                <div className="flex flex-wrap gap-2">
                  {(types.data ?? []).map((t) => {
                    const on = d.business_types.includes(t.name);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={on}
                        title={t.description}
                        onClick={() =>
                          set("business_types", on ? d.business_types.filter((x) => x !== t.name) : [...d.business_types, t.name])
                        }
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-sm transition-colors",
                          on ? "border-brand-500 bg-brand-50 font-medium text-brand-700" : "border-line text-fg-secondary hover:border-line-strong",
                        )}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                  {types.isPending && <Loader2 className="size-4 animate-spin text-fg-muted" />}
                </div>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Business registration number" required error={errors.trn_number} hint="CAC RC or BN number." htmlFor="trn_number">
                  <Input id="trn_number" maxLength={30} value={d.trn_number} onChange={(e) => set("trn_number", e.target.value)} />
                </Field>
                <Field label="Union membership number" required error={errors.trade_lisc_no} hint="Your market association number." htmlFor="trade_lisc_no">
                  <Input id="trade_lisc_no" maxLength={30} value={d.trade_lisc_no} onChange={(e) => set("trade_lisc_no", e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <StepTitle title="Where we pay you" intro="Sales are settled to this account. It must be in your or your business's name." />
              <Field label="Bank" required error={errors.settlement_bank} htmlFor="bank">
                <Select id="bank" value={d.settlement_bank} onChange={(e) => set("settlement_bank", e.target.value)}>
                  <option value="">{banks.isPending ? "Loading banks…" : "Choose your bank"}</option>
                  {(banks.data ?? [])
                    .filter((b) => b.active !== false)
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((b) => (
                      <option key={`${b.code}-${b.name}`} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Account number" required error={errors.account_number} htmlFor="acct">
                <Input
                  id="acct"
                  inputMode="numeric"
                  maxLength={10}
                  value={d.account_number}
                  onChange={(e) => set("account_number", e.target.value.replace(/\D/g, ""))}
                />
              </Field>
              <div className="min-h-12 rounded-lg bg-surface-sunken px-3 py-2 text-sm" aria-live="polite">
                {resolve.isFetching ? (
                  <span className="inline-flex items-center gap-2 text-fg-muted">
                    <Loader2 className="size-4 animate-spin" /> Checking account…
                  </span>
                ) : d.account_name ? (
                  <span className="inline-flex items-center gap-2 text-fg">
                    <CheckCircle2 className="size-4 text-(--color-success)" />
                    <span>
                      <span className="block text-xs text-fg-muted">Account name</span>
                      <span className="font-semibold">{d.account_name}</span>
                    </span>
                  </span>
                ) : resolve.isError ? (
                  <span className="text-(--color-danger)">We couldn&apos;t find that account at {bankName ?? "this bank"}. Check the number.</span>
                ) : (
                  <span className="text-fg-muted">Enter your bank and 10-digit account number and we&apos;ll confirm the name.</span>
                )}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <StepTitle title="Identity & documents" intro="We verify every seller before their store goes live." />
              <Field label="Full name on your ID" required error={errors.seller_name} htmlFor="seller_name">
                <Input id="seller_name" maxLength={50} value={d.seller_name} onChange={(e) => set("seller_name", e.target.value)} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Nationality" required htmlFor="nationality">
                  <CountrySelect id="nationality" value={d.seller_country} onChange={(v) => set("seller_country", v)} countries={countries.data} />
                </Field>
                <Field label="ID type" required htmlFor="id_type">
                  <Select id="id_type" value={d.id_type} onChange={(e) => set("id_type", e.target.value)}>
                    {ID_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Issued in" required htmlFor="issued">
                  <CountrySelect id="issued" value={d.id_issue_country} onChange={(v) => set("id_issue_country", v)} countries={countries.data} />
                </Field>
              </div>
              <DocumentField id="id_proof" label="ID document" hint="A clear photo or scan of both sides." value={d.id_proof} onChange={(v) => set("id_proof", v)} error={errors.id_proof} />
              <DocumentField id="trn_upload" label="Business registration certificate" hint="Your CAC certificate." value={d.trn_upload} onChange={(v) => set("trn_upload", v)} error={errors.trn_upload} />
            </>
          )}

          {step === 4 && (
            <>
              <StepTitle title="Check and submit" intro="Make sure everything is right — you can go back to any step." />
              <Review
                rows={[
                  ["Account", `${d.first_name} ${d.last_name} · ${d.email} · ${d.code} ${d.phone}`, 0],
                  ["Store", `${d.store_name} — ${d.business_address}`, 1],
                  ["Sells", d.business_types.join(", "), 1],
                  ["Registration", `RC/BN ${d.trn_number} · Union ${d.trade_lisc_no}`, 1],
                  ["Payout", `${d.account_name} · ${bankName ?? ""} · ${d.account_number}`, 2],
                  ["Identity", `${d.seller_name} · ${ID_TYPES.find((t) => t.value === d.id_type)?.label} (${d.id_issue_country})`, 3],
                  ["Documents", "ID and registration certificate added", 3],
                ]}
                onEdit={setStep}
              />
              <label className="flex items-start gap-2 text-sm text-fg-secondary">
                <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={d.agree} onChange={(e) => set("agree", e.target.checked)} />
                <span>
                  I confirm these details are accurate and agree to the{" "}
                  <Link href="/terms" target="_blank" className="font-medium text-brand-600 hover:underline">
                    seller terms
                  </Link>
                  .
                </span>
              </label>
              {errors.agree && <p className="text-xs text-(--color-danger)">{errors.agree}</p>}
            </>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
                <ArrowLeft className="size-4" /> Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={checking || submit.isPending}>
              {step === STEPS.length - 1 ? "Submit application" : "Continue"}
              {step < STEPS.length - 1 && <ArrowRight className="size-4" />}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function StepTitle({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="mb-2">
      <h2 className="text-lg font-bold text-fg">{title}</h2>
      <p className="text-sm text-fg-muted">{intro}</p>
    </div>
  );
}

function CountrySelect({
  id,
  value,
  onChange,
  countries,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  countries?: Array<{ country_name: string }>;
}) {
  const names = Array.from(new Set(["Nigeria", ...(countries ?? []).map((c) => c.country_name), "Ghana", "Benin", "Togo", "Cameroon", "Other"]));
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {names.map((n) => (
        <option key={n}>{n}</option>
      ))}
    </Select>
  );
}

/** Optional: lets buyers nearby find the store. Uses the browser's location. */
function LocationButton({
  lat,
  long,
  onLocate,
}: {
  lat: string;
  long: string;
  onLocate: (lat: string, long: string) => void;
}) {
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Button
        type="button"
        variant="outline"
        size="sm"
        loading={busy}
        onClick={() => {
          if (!navigator.geolocation) return toast.error("Your browser can't share its location");
          setBusy(true);
          navigator.geolocation.getCurrentPosition(
            (p) => {
              onLocate(p.coords.latitude.toFixed(6), p.coords.longitude.toFixed(6));
              setBusy(false);
            },
            () => {
              toast.error("Location not shared", { description: "You can skip this — it's optional." });
              setBusy(false);
            },
            { enableHighAccuracy: true, timeout: 10_000 },
          );
        }}
      >
        <LocateFixed className="size-4" /> {lat ? "Update shop location" : "Use my shop's location"}
      </Button>
      <span className="text-fg-muted">
        {lat && long ? `Pinned at ${lat}, ${long}` : "Optional — do this while you're at the shop."}
      </span>
    </div>
  );
}

function Review({ rows, onEdit }: { rows: Array<[string, string, number]>; onEdit: (step: number) => void }) {
  return (
    <dl className="divide-y divide-(--border-subtle) rounded-lg border border-line">
      {rows.map(([label, value, s]) => (
        <div key={label} className="flex items-start gap-3 px-3 py-2.5 text-sm">
          <dt className="w-28 shrink-0 text-fg-muted">{label}</dt>
          <dd className="min-w-0 flex-1 break-words text-fg">{value}</dd>
          <button type="button" onClick={() => onEdit(s)} className="shrink-0 text-xs font-medium text-brand-600 hover:underline">
            Edit
          </button>
        </div>
      ))}
    </dl>
  );
}
