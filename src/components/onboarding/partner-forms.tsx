"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { catalog, geo, onboarding } from "@/lib/api";
import { PhoneField, isValidEmail, isValidPhone } from "./fields";

type Errors = Record<string, string | undefined>;

function useStates() {
  return useQuery({ queryKey: ["geo", "states"], queryFn: geo.states, staleTime: Infinity });
}

function Done({ title, body, cta }: { title: string; body: React.ReactNode; cta?: React.ReactNode }) {
  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <PartyPopper className="mx-auto size-10 text-brand-500" />
      <h1 className="mt-4 text-2xl font-bold text-fg">{title}</h1>
      <p className="mt-2 text-fg-secondary">{body}</p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        {cta}
        <Button asChild variant="outline">
          <Link href="/">Back to shopping</Link>
        </Button>
      </div>
    </Card>
  );
}

function Terms({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div>
      <label className="flex items-start gap-2 text-sm text-fg-secondary">
        <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>
          I agree to the{" "}
          <Link href="/terms" target="_blank" className="font-medium text-brand-600 hover:underline">
            terms of service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank" className="font-medium text-brand-600 hover:underline">
            privacy policy
          </Link>
          .
        </span>
      </label>
      {error && <p className="mt-1 text-xs text-(--color-danger)">{error}</p>}
    </div>
  );
}

function StateSelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const states = useStates();
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{states.isPending ? "Loading…" : "Choose a state"}</option>
      {(states.data ?? [])
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((s) => (
          <option key={s.id} value={s.name}>
            {s.name}
          </option>
        ))}
    </Select>
  );
}

const onError = (e: unknown) =>
  toast.error("We couldn't submit your application", {
    description: e instanceof Error ? e.message : "Please try again.",
  });

// ─────────────────────────────── Individual seller ───────────────────────────

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "pcm", label: "Pidgin" },
  { value: "yo", label: "Yoruba" },
  { value: "ig", label: "Igbo" },
  { value: "ha", label: "Hausa" },
];

const EDUCATION = [
  { value: "highSchool", label: "Secondary school" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "bachelorsDegree", label: "Bachelor's degree" },
  { value: "mastersDegree", label: "Master's degree" },
  { value: "doctorate", label: "Doctorate" },
  { value: "vocational", label: "Vocational / trade" },
];

/**
 * Individual (reseller) sign-up: no store or company documents; an admin
 * reviews the application from Seller requests.
 */
export function IndividualSellerForm() {
  const [f, setF] = React.useState({
    name: "",
    email: "",
    code: "+234",
    phone: "",
    gender: "",
    age: "",
    language: "en",
    education: "",
    business_location: "",
    visa_status: "citizen",
    interest: "",
    agree: false,
  });
  const [errors, setErrors] = React.useState<Errors>({});
  const set = (k: keyof typeof f, v: string | boolean) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const departments = useQuery({ queryKey: ["category-tree"], queryFn: () => catalog.categoryTree() });

  const submit = useMutation({
    mutationFn: () =>
      onboarding.createIndividualSeller({
        name: f.name.trim(),
        email: f.email.trim(),
        code: f.code,
        phone: f.phone,
        gender: f.gender,
        age: Number(f.age),
        language: f.language,
        education: f.education || undefined,
        business_location: f.business_location,
        visa_status: f.visa_status,
        interest: f.interest,
      }),
    onError,
  });

  if (submit.isSuccess)
    return (
      <Done
        title="Application received"
        body={
          <>
            Thanks, {f.name.split(" ")[0]}. We&apos;ll review your application and email{" "}
            <span className="font-medium text-fg">{f.email}</span> with next steps.
          </>
        }
      />
    );

  return (
    <Card className="mx-auto max-w-2xl p-5 sm:p-6">
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const er: Errors = {};
          if (!f.name.trim()) er.name = "Enter your full name";
          if (!isValidEmail(f.email)) er.email = "Enter a valid email address";
          if (!isValidPhone(f.phone)) er.phone = "Enter a valid phone number";
          if (!f.gender) er.gender = "Choose one";
          const age = Number(f.age);
          if (!age || age < 18 || age > 100) er.age = "You must be 18 or older";
          if (!f.business_location) er.business_location = "Choose your state";
          if (!f.interest) er.interest = "Choose what you'd like to sell";
          if (!f.agree) er.agree = "Please accept the terms";
          setErrors(er);
          if (Object.keys(er).length === 0) submit.mutate();
        }}
      >
        <Field label="Full name" required error={errors.name} htmlFor="ind-name">
          <Input id="ind-name" autoComplete="name" maxLength={80} value={f.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email address" required error={errors.email} htmlFor="ind-email">
            <Input id="ind-email" type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <PhoneField id="ind-phone" code={f.code} phone={f.phone} onCode={(v) => set("code", v)} onPhone={(v) => set("phone", v)} error={errors.phone} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Gender" required error={errors.gender} htmlFor="ind-gender">
            <Select id="ind-gender" value={f.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Choose</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Prefer not to say</option>
            </Select>
          </Field>
          <Field label="Age" required error={errors.age} htmlFor="ind-age">
            <Input id="ind-age" type="number" min={18} max={100} inputMode="numeric" value={f.age} onChange={(e) => set("age", e.target.value)} />
          </Field>
          <Field label="Preferred language" required htmlFor="ind-lang">
            <Select id="ind-lang" value={f.language} onChange={(e) => set("language", e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="State" required error={errors.business_location} htmlFor="ind-state">
            <StateSelect id="ind-state" value={f.business_location} onChange={(v) => set("business_location", v)} />
          </Field>
          <Field label="Residency" required htmlFor="ind-res">
            <Select id="ind-res" value={f.visa_status} onChange={(e) => set("visa_status", e.target.value)}>
              <option value="citizen">Nigerian citizen</option>
              <option value="resident">Resident</option>
            </Select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What would you like to sell?" required error={errors.interest} htmlFor="ind-int">
            <Select id="ind-int" value={f.interest} onChange={(e) => set("interest", e.target.value)}>
              <option value="">Choose a department</option>
              {(departments.data ?? []).map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Education" htmlFor="ind-edu">
            <Select id="ind-edu" value={f.education} onChange={(e) => set("education", e.target.value)}>
              <option value="">Prefer not to say</option>
              {EDUCATION.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Terms checked={f.agree} onChange={(v) => set("agree", v)} error={errors.agree} />
        <div className="border-t border-line pt-4 text-right">
          <Button type="submit" loading={submit.isPending}>
            Submit application
          </Button>
        </div>
      </form>
    </Card>
  );
}
