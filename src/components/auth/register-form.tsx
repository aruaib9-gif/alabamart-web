"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { auth } from "@/lib/api";

interface Form {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
}

const empty: Form = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  password: "",
  confirm: "",
};

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = React.useState<Form>(empty);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Form, string>>>({});
  const [accepted, setAccepted] = React.useState(false);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const register = useMutation({
    mutationFn: () =>
      auth.signup({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\s/g, ""),
        code: "+234",
        password: form.password,
      }),
    onSuccess: () => {
      toast.success("Account created", {
        description: "Check your email to verify your address, then sign in.",
      });
      router.push("/login");
    },
    onError: (error) => {
      toast.error("Could not create your account", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Partial<Record<keyof Form, string>> = {};
    if (!form.first_name.trim()) next.first_name = "Enter your first name";
    if (!form.last_name.trim()) next.last_name = "Enter your last name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email address";
    if (!/^(\+?234|0)[\d\s-]{9,}$/.test(form.phone.trim()))
      next.phone = "Enter a valid Nigerian phone number";
    if (form.password.length < 8) next.password = "Use at least 8 characters";
    if (form.password !== form.confirm) next.confirm = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    if (!accepted) {
      toast.error("Please accept the terms to continue");
      return;
    }
    register.mutate();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-fg">Create your account</h1>
      <p className="mt-1 text-sm text-fg-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" required error={errors.first_name} htmlFor="first_name">
            <Input
              id="first_name"
              autoComplete="given-name"
              value={form.first_name}
              onChange={(e) => set("first_name", e.target.value)}
              invalid={Boolean(errors.first_name)}
            />
          </Field>
          <Field label="Last name" required error={errors.last_name} htmlFor="last_name">
            <Input
              id="last_name"
              autoComplete="family-name"
              value={form.last_name}
              onChange={(e) => set("last_name", e.target.value)}
              invalid={Boolean(errors.last_name)}
            />
          </Field>
        </div>

        <Field label="Email address" required error={errors.email} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            invalid={Boolean(errors.email)}
          />
        </Field>

        <Field label="Phone number" required error={errors.phone} htmlFor="phone">
          <Input
            id="phone"
            type="tel"
            placeholder="0801 234 5678"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            invalid={Boolean(errors.phone)}
          />
        </Field>

        <Field
          label="Password"
          required
          error={errors.password}
          htmlFor="password"
          hint="At least 8 characters."
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            invalid={Boolean(errors.password)}
          />
        </Field>

        <Field label="Confirm password" required error={errors.confirm} htmlFor="confirm">
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => set("confirm", e.target.value)}
            invalid={Boolean(errors.confirm)}
          />
        </Field>

        <label className="flex cursor-pointer items-start gap-2 text-sm text-fg-secondary">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 size-4 rounded border-line-strong accent-(--color-brand-500)"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="font-medium text-brand-600 hover:underline">
              terms of service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-medium text-brand-600 hover:underline">
              privacy policy
            </Link>
            .
          </span>
        </label>

        <Button type="submit" size="lg" block loading={register.isPending}>
          Create account
        </Button>
      </form>
    </div>
  );
}
