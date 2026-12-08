import { siteConfig } from "@/config/site";

// The fields of the quote form (src/components/site/ContactForm.tsx).
export interface QuoteFormValues {
  name: string;
  email: string;
  phone: string;
  company: string;
  contact_preference: string;
  event_date: string;
  event_date_tbc: boolean;
  venue: string;
  event_type: string;
  audience_size: string;
  budget_range: string;
  decision_deadline: string;
  lead_source: string;
  message: string;
  honeypot: string;
}

// What the visitor has typed so far, as a ready-to-send email. Used only when
// the human check fails, so an enquiry is not lost with it. Built in the
// visitor's browser and opened in their own mail app; nothing is sent to us.
export function buildEnquiryMailto(form: QuoteFormValues, servicesNeeded: string[], formContext: string): string {
  const lines = [
    ["Name", form.name],
    ["Email", form.email],
    ["Phone", form.phone],
    ["Company", form.company],
    ["Preferred response", form.contact_preference],
    ["Event type", form.event_type],
    ["Event date", form.event_date_tbc ? "Not confirmed yet" : form.event_date],
    ["Venue / town", form.venue],
    ["Audience size", form.audience_size],
    ["Services needed", servicesNeeded.join(", ")],
    ["Budget", form.budget_range],
    ["Quote / decision deadline", form.decision_deadline],
    ["Heard about EventSound via", form.lead_source],
    ["Enquiring about", formContext === "General enquiry" ? "" : formContext],
  ]
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`);

  const body = [...lines, "", "Event details:", form.message.trim()].join("\n");
  const subject = `Quote request${form.name.trim() ? ` from ${form.name.trim()}` : ""}`;
  return `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
