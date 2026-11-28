"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { api, endpoints } from "@/lib/api";

const blank = { name: "", email: "", subject: "", message: "" };

export function ContactForm() {
  const [form, setForm] = React.useState(blank);

  const send = useMutation({
    mutationFn: () => api.post(endpoints.enquiry, form, { anonymous: true }),
    onSuccess: () => {
      toast.success("Message sent");
      setForm(blank);
    },
    onError: (e) =>
      toast.error("Could not send your message", {
        description: e instanceof Error ? e.message : "Please email us instead.",
      }),
  });

  if (send.isSuccess) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-(--color-success)" />
          <div>
            <p className="text-sm font-semibold text-fg">Thanks — we have your message</p>
            <p className="mt-0.5 text-sm text-fg-muted">
              Our support team will reply by email within one working day.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => send.reset()}>
              Send another message
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <h2 className="mb-4 text-base font-bold text-fg">Send us a message</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" required htmlFor="contact-name">
              <Input
                id="contact-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Email address" required htmlFor="contact-email">
              <Input
                id="contact-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Subject" required htmlFor="contact-subject">
            <Input
              id="contact-subject"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </Field>

          <Field label="Message" required htmlFor="contact-message">
            <Textarea
              id="contact-message"
              rows={5}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </Field>

          <Button type="submit" loading={send.isPending}>
            Send message
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
