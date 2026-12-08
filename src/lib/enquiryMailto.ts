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

const MAX_MAILTO_DETAILS = 1200;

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

  // Some mail apps drop or cut a very long mailto address, so a long brief
  // is shortened here and the visitor is told to add the rest.
  const details = form.message.trim();
  const shownDetails = details.length > MAX_MAILTO_DETAILS
    ? `${details.slice(0, MAX_MAILTO_DETAILS)}…\n[Cut short here: please paste the rest of your details.]`
    : details;
  const body = [...lines, "", "Event details:", shownDetails].join("\n");
  const subject = `Quote request${form.name.trim() ? ` from ${form.name.trim()}` : ""}`;
  return `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
