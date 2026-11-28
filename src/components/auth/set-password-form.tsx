"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { auth } from "@/lib/api";

type Mode = "reset" | "admin-reset" | "invite";

const COPY: Record<Mode, { title: string; intro: string; done: string; doneBody: string; submit: string }> = {
  reset: {
    title: "Choose a new password",
    intro: "Enter a new password for your account.",
    done: "Password updated",
    doneBody: "You can now sign in with your new password.",
    submit: "Update password",
  },
  "admin-reset": {
    title: "Reset your admin password",
    intro: "Enter a new password for your admin account.",
    done: "Password updated",
    doneBody: "Sign in to the admin console with your new password.",
    submit: "Update password",
  },
  invite: {
    title: "Join the admin team",
    intro: "You've been invited to manage Alaba Marketplace. Set your name and a password to accept.",
    done: "Invitation accepted",
    doneBody: "Your admin account is ready. Sign in to open the admin console.",
    submit: "Accept invitation",
  },
};

/**
 * The landing page for every emailed password link: buyer resets, admin
 * resets and admin invitations. The token comes from the URL.
 */
export function SetPasswordForm({ mode, token }: { mode: Mode; token: string | null }) {
  const copy = COPY[mode];
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [errors, setErrors] = React.useState<{ password?: string; confirm?: string; name?: string }>({});

  const submit = useMutation({
    mutationFn: () => {
      if (!token) throw new Error("missing token");
      if (mode === "invite")
        return auth.acceptAdminInvite(token, {
          password,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        });
      return auth.resetPassword(token, password);
    },
  });

  if (!token) {
    return (
      <Notice
        title="This link is incomplete"
        body="Open the link from your email again, or request a new one."
        action={
          mode === "invite" ? undefined : (
            <Button asChild block>
              <Link href="/forgot-password">Request a new link</Link>
            </Button>
          )
        }
      />
    );
  }

  if (submit.isSuccess) {
    return (
      <Notice
        icon={<CheckCircle2 className="size-7 text-(--color-success)" />}
        title={copy.done}
        body={copy.doneBody}
        action={
          <Button asChild block>
            <Link href={mode === "reset" ? "/login" : "/login?next=/admin"}>Sign in</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <span className="grid size-12 place-items-center rounded-full bg-brand-50">
        <KeyRound className="size-6 text-brand-600" />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-fg">{copy.title}</h1>
      <p className="mt-1 text-sm text-fg-muted">{copy.intro}</p>

      <form
        className="mt-7 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (mode === "invite" && !firstName.trim()) next.name = "Enter your first name";
          if (password.length < 8) next.password = "Use at least 8 characters";
          if (confirm !== password) next.confirm = "Passwords do not match";
          setErrors(next);
          if (Object.keys(next).length === 0) submit.mutate();
        }}
      >
        {mode === "invite" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" required error={errors.name} htmlFor="sp-first">
              <Input id="sp-first" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </Field>
            <Field label="Last name" htmlFor="sp-last">
              <Input id="sp-last" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </Field>
          </div>
        )}
        <Field label="New password" required error={errors.password} hint="At least 8 characters." htmlFor="sp-pw">
          <Input
            id="sp-pw"
            type="password"
            autoComplete="new-password"
            value={password}
            invalid={Boolean(errors.password)}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Confirm password" required error={errors.confirm} htmlFor="sp-confirm">
          <Input
            id="sp-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            invalid={Boolean(errors.confirm)}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>

        {submit.isError && (
          <p role="alert" className="rounded-md bg-(--color-danger-soft) px-3 py-2 text-sm text-(--color-danger)">
            {submit.error instanceof Error && submit.error.message !== "missing token"
              ? submit.error.message
              : "This link has expired or was already used."}{" "}
            {mode !== "invite" && (
              <Link href="/forgot-password" className="font-medium underline">
                Request a new link
              </Link>
            )}
          </p>
        )}

        <Button type="submit" size="lg" block loading={submit.isPending}>
          {copy.submit}
        </Button>
      </form>
    </div>
  );
}

function Notice({
  icon,
  title,
  body,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center">
      {icon && <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface-sunken">{icon}</span>}
      <h1 className="mt-4 text-xl font-bold text-fg">{title}</h1>
      <p className="mt-2 text-sm text-fg-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
