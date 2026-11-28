"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { account } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/store/auth-store";

export function SettingsForm() {
  const { user } = useAuth();
  const setUser = useAuthStore((s) => s.setUser);

  const [firstName, setFirstName] = React.useState(user?.first_name ?? "");
  const [lastName, setLastName] = React.useState(user?.last_name ?? "");
  const [phone, setPhone] = React.useState(user?.phone ?? "");

  const [oldPassword, setOldPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");

  // Values arrive after hydration, so seed the fields once they do.
  React.useEffect(() => {
    if (!user) return;
    setFirstName((v) => v || user.first_name || "");
    setLastName((v) => v || user.last_name || "");
    setPhone((v) => v || user.phone || "");
  }, [user]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      const updated = await account.updateName(firstName.trim(), lastName.trim());
      if (phone.trim() && phone.trim() !== user?.phone) {
        await account.updatePhone(phone.replace(/\s/g, ""), user?.code ?? "+234");
      }
      return updated;
    },
    onSuccess: (updated) => {
      if (updated && user) setUser({ ...user, ...updated });
      toast.success("Profile updated");
    },
    onError: (e) =>
      toast.error("Could not update your profile", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const changePassword = useMutation({
    mutationFn: () => account.changePassword(user?.id ?? "", oldPassword, newPassword),
    onSuccess: () => {
      toast.success("Password changed");
      setOldPassword("");
      setNewPassword("");
      setConfirm("");
    },
    onError: (e) =>
      toast.error("Could not change your password", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  return (
    <div className="space-y-5">
      <h1 className="text-lg font-bold text-fg">Account settings</h1>

      <Card>
        <CardContent>
          <h2 className="mb-4 text-sm font-bold text-fg">Profile</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" htmlFor="first">
                <Input id="first" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </Field>
              <Field label="Last name" htmlFor="last">
                <Input id="last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </Field>
            </div>

            <Field
              label="Email address"
              htmlFor="email"
              hint="Contact support to change the email on your account."
            >
              <Input id="email" value={user?.email ?? ""} disabled />
            </Field>

            <Field label="Phone number" htmlFor="phone">
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>

            <Button type="submit" loading={saveProfile.isPending}>
              Save changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h2 className="mb-4 text-sm font-bold text-fg">Change password</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newPassword.length < 8) {
                toast.error("New password must be at least 8 characters");
                return;
              }
              if (newPassword !== confirm) {
                toast.error("The new passwords do not match");
                return;
              }
              changePassword.mutate();
            }}
            className="space-y-4"
          >
            <Field label="Current password" required htmlFor="old-password">
              <Input
                id="old-password"
                type="password"
                autoComplete="current-password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password" required htmlFor="new-password">
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Field>
              <Field label="Confirm new password" required htmlFor="confirm-password">
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </Field>
            </div>
            <Button type="submit" loading={changePassword.isPending}>
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
