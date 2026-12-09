// Keeps a copy of every website enquiry in the site's own database, so an
// enquiry is not lost when its email fails to send (owner, 9 Dec 2026: the
// form had only ever emailed, and a 39-day gap in summer 2026 could not be
// explained afterwards because nothing else had recorded what was sent).
//
// Used by netlify/functions/contact.ts. Nothing here may stop an enquiry from
// being emailed: every call gives up after a short wait and reports failure
// instead of throwing.

export interface EnquiryStore {
  url: string;
  key: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  event_date: string;
  event_type: string;
  venue: string;
  audience_size: string;
  services: string[];
  budget_range: string;
  message: string;
  /** Where the enquiry came from and how it was checked. Empty values are left out. */
  details: Record<string, string>;
}

const TIMEOUT_MS = 2_500;

/** The store to save to, or null when the site has no database address set. */
export function enquiryStore(url: string | undefined, key: string | undefined): EnquiryStore | null {
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

async function send(store: EnquiryStore, path: string, body: unknown): Promise<number> {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${store.url}/rest/v1/${path}`, {
      method: "POST",
      headers: {
        apikey: store.key,
        Authorization: `Bearer ${store.key}`,
        "Content-Type": "application/json",
        // The public key may add a row but not read one back.
        Prefer: "return=minimal",
      },
      body: JSON.stringify(body),
      signal: giveUp.signal,
    });
    return response.status;
  } catch {
    return 0;
  } finally {
    clearTimeout(timer);
  }
}

const nullIfEmpty = (value: string) => value || null;

/** Saves the enquiry. Returns true when the database confirmed the row. */
export async function saveEnquiry(store: EnquiryStore, record: EnquiryRecord): Promise<boolean> {
  const details = Object.fromEntries(Object.entries(record.details).filter(([, value]) => value));
  const core = {
    id: record.id,
    // The table requires both; the one-page form asks for either an email or a phone.
    name: record.name,
    email: record.email,
    phone: nullIfEmpty(record.phone),
    company: nullIfEmpty(record.company),
    event_date: nullIfEmpty(record.event_date),
    event_type: nullIfEmpty(record.event_type),
    venue: nullIfEmpty(record.venue),
    audience_size: nullIfEmpty(record.audience_size),
    services: record.services.length > 0 ? record.services : null,
    budget_range: nullIfEmpty(record.budget_range),
    message: record.message,
  };

  const status = await send(store, "quote_submissions", { ...core, details });
  if (status >= 200 && status < 300) return true;
  // 400 is what the database answers when it has no "details" column yet
  // (migration 20261209000001 not run). The enquiry itself is still worth keeping.
  if (status === 400) {
    const retry = await send(store, "quote_submissions", core);
    return retry >= 200 && retry < 300;
  }
  return false;
}

/** Records whether the enquiry's email went out. Best effort. */
export async function markEnquiryEmail(store: EnquiryStore, id: string, sent: boolean): Promise<void> {
  await send(store, "rpc/mark_quote_email", { p_id: id, p_sent: sent });
}
