"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { auth } from "@/lib/api";
import { useAuthStore, isAdmin, isSeller } from "@/store/auth-store";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const signIn = useAuthStore((s) => s.signIn);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({});

  const next = searchParams.get("next");

  const login = useMutation({
    mutationFn: () => auth.login(email.trim(), password),
    onSuccess: (session) => {
      signIn(session);
      toast.success(`Welcome back${session.user?.first_name ? `, ${session.user.first_name}` : ""}`);

      // Send each role to where it actually works.
      if (next) router.push(next);
      else if (isAdmin(session.user)) router.push("/admin");
      else if (isSeller(session.user)) router.push("/seller");
      else router.push("/account");
      router.refresh();
    },
    onError: (error) => {
      toast.error("Sign in failed", {
        description: error instanceof Error ? error.message : "Check your details and try again.",
      });
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address";
    if (password.length < 6) next.password = "Password must be at least 6 characters";
    setErrors(next);
    if (Object.keys(next).length === 0) login.mutate();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-fg">Sign in</h1>
      <p className="mt-1 text-sm text-fg-muted">
        New to Alaba Marketplace?{" "}
        <Link href="/register" className="font-medium text-brand-600 hover:underline">
          Create an account
        </Link>
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <Field label="Email address" required error={errors.email} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((x) => ({ ...x, email: undefined }));
            }}
            invalid={Boolean(errors.email)}
          />
        </Field>

        <Field label="Password" required error={errors.password} htmlFor="password">
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((x) => ({ ...x, password: undefined }));
              }}
              invalid={Boolean(errors.password)}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-fg-muted hover:text-fg"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-brand-600 hover:underline"
          >
            Forgot your password?
          </Link>
        </div>

        <Button type="submit" size="lg" block loading={login.isPending}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-fg-muted">
        By signing in you agree to our{" "}
        <Link href="/terms" className="underline hover:text-brand-600">
          terms of service
        </Link>
        .
      </p>
    </div>
  );
}
