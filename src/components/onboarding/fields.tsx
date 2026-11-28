"use client";

import * as React from "react";
import { CheckCircle2, FileUp, Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { onboarding } from "@/lib/api";
import { cn } from "@/lib/utils";

export const COUNTRY_CODES = [
  { code: "+234", label: "🇳🇬 +234" },
  { code: "+233", label: "🇬🇭 +233" },
  { code: "+229", label: "🇧🇯 +229" },
  { code: "+228", label: "🇹🇬 +228" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+1", label: "🇺🇸 +1" },
];

/** Country code plus local number, the shape every sign-up endpoint expects. */
export function PhoneField({
  code,
  phone,
  onCode,
  onPhone,
  error,
  id = "phone",
  label = "Phone number",
}: {
  code: string;
  phone: string;
  onCode: (v: string) => void;
  onPhone: (v: string) => void;
  error?: string;
  id?: string;
  label?: string;
}) {
  return (
    <Field label={label} required error={error} htmlFor={id}>
      <div className="flex gap-2">
        <Select aria-label="Country code" value={code} onChange={(e) => onCode(e.target.value)} className="w-28 shrink-0">
          {COUNTRY_CODES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </Select>
        <Input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="8012345678"
          value={phone}
          invalid={Boolean(error)}
          // Numbers only, and no leading zero after a country code.
          onChange={(e) => onPhone(e.target.value.replace(/\D/g, "").replace(/^0+/, ""))}
        />
      </div>
    </Field>
  );
}

export function isValidPhone(phone: string) {
  return phone.length >= 7 && phone.length <= 15;
}

export function isValidEmail(email: string) {
  return /^\S+@\S+\.\S+$/.test(email);
}

/**
 * A KYC document: upload a file, or — while the backend's storage is
 * unavailable — paste a link to it (Google Drive, Dropbox…).
 */
export function DocumentField({
  label,
  hint,
  value,
  onChange,
  error,
  id,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  error?: string;
  id: string;
}) {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string>();
  const [fileName, setFileName] = React.useState<string>();
  const [mode, setMode] = React.useState<"upload" | "link">("upload");

  async function upload(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Files must be under 10 MB.");
      return;
    }
    setUploading(true);
    setUploadError(undefined);
    try {
      onChange(await onboarding.uploadDocument(file));
      setFileName(file.name);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
      setMode("link");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <Field label={label} required hint={hint} error={error} htmlFor={id}>
      <div className={cn("rounded-lg border border-dashed p-3", error ? "border-(--color-danger)" : "border-line-strong")}>
        {value && mode === "upload" ? (
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-sm text-fg">
              <CheckCircle2 className="size-4 shrink-0 text-(--color-success)" />
              <span className="truncate">{fileName ?? "Document uploaded"}</span>
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
              Replace
            </Button>
          </div>
        ) : mode === "upload" ? (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 py-3 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
            {uploading ? "Uploading…" : "Choose a file (PDF, JPG or PNG)"}
          </button>
        ) : (
          <Input
            id={id}
            type="url"
            placeholder="https://drive.google.com/…"
            value={value}
            onChange={(e) => onChange(e.target.value.trim())}
          />
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
      </div>
      {uploadError && (
        <p className="mt-1 text-xs text-(--color-warning)">
          {uploadError}. Upload a copy to Google Drive or Dropbox and paste a link that anyone can view.
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          setMode(mode === "upload" ? "link" : "upload");
          onChange("");
          setFileName(undefined);
        }}
        className="mt-1 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg"
      >
        <Link2 className="size-3" />
        {mode === "upload" ? "Paste a link instead" : "Upload a file instead"}
      </button>
    </Field>
  );
}

/** Numbered progress across the top of a multi-step form. */
export function StepProgress({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2" aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                state === "done" && "bg-brand-500 text-white",
                state === "current" && "bg-brand-50 text-brand-700 ring-2 ring-brand-500",
                state === "todo" && "bg-surface-sunken text-fg-muted",
              )}
            >
              {state === "done" ? "✓" : i + 1}
            </span>
            <span
              className={cn(
                "hidden text-xs font-medium md:inline",
                state === "todo" ? "text-fg-muted" : "text-fg",
              )}
            >
              {label}
            </span>
            {i < steps.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
