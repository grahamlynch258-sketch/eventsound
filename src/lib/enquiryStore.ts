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

// The whole function has about ten seconds (Netlify stops it after that) and
// the human check and the email need most of them. So the save, including its
// one retry, shares a single deadline, and recording the email result gets less.
const SAVE_DEADLINE_MS = 2_000;
const MARK_TIMEOUT_MS = 1_000;
// Not worth starting a second attempt with less than this left.
const MIN_ATTEMPT_MS = 300;

/** The store to save to, or null when the site has no database address set. */
export function enquiryStore(url: string | undefined, key: string | undefined): EnquiryStore | null {
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

interface Answer {
  /** HTTP status, or 0 when the database did not answer in time. */
  status: number;
  text: string;
}

async function send(store: EnquiryStore, path: string, body: unknown, timeoutMs: number): Promise<Answer> {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), timeoutMs);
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
    const ok = response.status >= 200 && response.status < 300;
    // The answer's text is only needed to tell one kind of refusal from another.
    const text = ok || typeof response.text !== "function" ? "" : await response.text().catch(() => "");
    return { status: response.status, text };
  } catch {
    return { status: 0, text: "" };
  } finally {
    clearTimeout(timer);
  }
}

const nullIfEmpty = (value: string) => value || null;

const ok = (answer: Answer) => answer.status >= 200 && answer.status < 300;

/**
 * Saves the enquiry. Returns true when the database confirmed the row. False
 * means "not confirmed": a save that timed out may still have gone through.
 */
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

  const deadline = Date.now() + SAVE_DEADLINE_MS;
  const first = await send(store, "quote_submissions", { ...core, details }, SAVE_DEADLINE_MS);
  if (ok(first)) return true;
  // The database has no "details" column yet (migration 20261209000001 not
  // run): PostgREST refuses with 400 and code PGRST204. The enquiry itself is
  // still worth keeping, so it is sent again without them, in the time left.
  const left = deadline - Date.now();
  if (first.status === 400 && /PGRST204|details/.test(first.text) && left >= MIN_ATTEMPT_MS) {
    return ok(await send(store, "quote_submissions", core, left));
  }
  return false;
}

/** Records whether the enquiry's email went out. Best effort. */
export async function markEnquiryEmail(store: EnquiryStore, id: string, sent: boolean): Promise<void> {
  await send(store, "rpc/mark_quote_email", { p_id: id, p_sent: sent }, MARK_TIMEOUT_MS);
}
