// Reading helpers for the admin list of saved website enquiries
// (src/pages/admin/Quotes.tsx). The rows are written by src/lib/enquiryStore.ts.

export interface SavedEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  event_date: string | null;
  event_type: string | null;
  venue: string | null;
  audience_size: string | null;
  services: string[] | null;
  budget_range: string | null;
  message: string | null;
  status: string;
  created_at: string;
  /** Missing until migration 20261209000001 has been run on the database. */
  details?: unknown;
  email_sent?: boolean | null;
}

export type EmailState = "sent" | "failed" | "unknown" | "not_recorded";

// The form sets the flag within seconds. A row still without one after this
// long means the function stopped before it could say whether the email went.
const SETTLE_MS = 2 * 60 * 1000;

export function emailState(row: Pick<SavedEnquiry, "email_sent" | "created_at">, now: number): EmailState {
  // No such column yet: nothing can be said, so nothing is shown.
  if (row.email_sent === undefined) return "not_recorded";
  if (row.email_sent === true) return "sent";
  if (row.email_sent === false) return "failed";
  return now - new Date(row.created_at).getTime() > SETTLE_MS ? "unknown" : "not_recorded";
}

const SOURCE_LABELS: [string, string][] = [
  ["form_context", "Form"],
  ["landing_page", "Sent from page"],
  ["referrer", "Came from"],
  ["ai_source", "AI source"],
  ["first_landing_page", "First page seen"],
  ["first_referrer", "First came from"],
  ["utm_source", "Campaign source"],
  ["utm_medium", "Campaign medium"],
  ["utm_campaign", "Campaign"],
  ["gclid", "Google ad click"],
  ["msclkid", "Microsoft ad click"],
  ["lead_source", "They said they found us by"],
  ["contact_preference", "Prefers"],
  ["decision_deadline", "Decision by"],
  ["human_check", "Human check"],
];

/** The saved source details as label and value pairs, in a fixed order, blanks left out. */
export function describeSource(details: unknown): [string, string][] {
  if (!details || typeof details !== "object" || Array.isArray(details)) return [];
  const values = details as Record<string, unknown>;
  return SOURCE_LABELS.flatMap(([key, label]): [string, string][] => {
    const value = values[key];
    return typeof value === "string" && value ? [[label, value]] : [];
  });
}

/** Enquiries per calendar month, newest month first, for the months that have any. */
export function monthlyCounts(rows: Pick<SavedEnquiry, "created_at">[], limit = 12): { month: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const date = new Date(row.created_at);
    if (Number.isNaN(date.getTime())) continue;
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, limit)
    .map(([month, count]) => {
      const [year, monthNumber] = month.split("-").map(Number);
      const label = new Date(year, monthNumber - 1, 1).toLocaleString("en-IE", { month: "short", year: "numeric" });
      return { month, label, count };
    });
}
