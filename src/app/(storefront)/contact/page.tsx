import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { StaticPage } from "@/components/layout/static-page";
import { ContactForm } from "@/components/layout/contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Reach the Alaba Marketplace support team by phone, email or the contact form.",
};

export default function ContactPage() {
  return (
    <StaticPage
      title="Contact us"
      lead="We answer within one working day, Monday to Saturday."
      crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {[
          [Phone, "Call us", "+234 807 542 6790", "tel:+2348075426790"],
          [Mail, "Email us", "support@alabamart.ng", "mailto:support@alabamart.ng"],
          [MessageCircle, "WhatsApp", "Chat with support", "https://wa.me/2348075426790"],
          [MapPin, "Visit", "B439 Electronic Line, Alaba Market, Lagos", null],
        ].map(([Icon, label, value, href]) => {
          const I = Icon as typeof Phone;
          const content = (
            <>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                <I className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  {label as string}
                </span>
                <span className="block text-sm font-medium text-fg">{value as string}</span>
              </span>
            </>
          );
          return (
            <li key={label as string}>
              {href ? (
                <a
                  href={href as string}
                  className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:border-brand-500"
                >
                  {content}
                </a>
              ) : (
                <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4">
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <ContactForm />
    </StaticPage>
  );
}
