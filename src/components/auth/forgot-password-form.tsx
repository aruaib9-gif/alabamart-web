"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { auth } from "@/lib/api";

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string>();

  const request = useMutation({
    mutationFn: () => auth.forgotPassword(email.trim()),
  });

  // Always report success: confirming which emails exist would leak accounts.
  if (request.isSuccess || request.isError) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50">
          <MailCheck className="size-7 text-brand-600" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-fg">Check your inbox</h1>
        <p className="mt-2 text-sm text-fg-muted">
          If an account exists for <span className="font-medium text-fg">{email}</span>, we have
          sent a password reset link. It expires in 60 minutes.
        </p>
        <Button asChild variant="outline" block className="mt-6">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-fg">Reset your password</h1>
      <p className="mt-1 text-sm text-fg-muted">
        Enter the email on your account and we will send you a reset link.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^\S+@\S+\.\S+$/.test(email)) {
            setError("Enter a valid email address");
            return;
          }
          setError(undefined);
          request.mutate();
        }}
        className="mt-7 space-y-4"
      >
        <Field label="Email address" required error={error} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(undefined);
            }}
            invalid={Boolean(error)}
          />
        </Field>

        <Button type="submit" size="lg" block loading={request.isPending}>
          Send reset link
        </Button>

        <p className="text-center text-sm text-fg-muted">
          Remembered it?{" "}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
