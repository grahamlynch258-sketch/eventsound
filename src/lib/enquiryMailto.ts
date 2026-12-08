import { siteConfig } from "@/config/site";

// The fields of the quote form (src/components/site/ContactForm.tsx).
export interface QuoteFormValues {
  name: string;
  email: string;
  phone: string;
  need: string;
  event_date: string;
  event_date_tbc: boolean;
  venue: string;
  message: string;
  honeypot: string;
}

// What the visitor has typed so far, as a ready-to-send email. Offered only
// when the form could not send, so an enquiry is not lost with it. Built in
// the visitor's browser and opened in their own mail app; nothing is sent to us.
export function buildEnquiryMailto(form: QuoteFormValues, formContext: string): string {
  const lines = [
    ["Name", form.name],
    ["Email", form.email],
    ["Phone", form.phone],
    ["Event date", form.event_date_tbc ? "Not confirmed yet" : form.event_date],
    ["What I need", form.need],
    ["Venue / town", form.venue],
    ["Enquiring about", formContext === "General enquiry" || formContext === form.need ? "" : formContext],
  ]
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`);

  const body = [...lines, "", "Event details:", form.message.trim()].join("\n");
  const subject = `Quote request${form.name.trim() ? ` from ${form.name.trim()}` : ""}`;
  return `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
