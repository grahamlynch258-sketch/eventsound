import type { Handler } from "@netlify/functions";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { detectAiSource } from "../../src/lib/aiSource";
import { enquiryStore, markEnquiryEmail, saveEnquiry } from "../../src/lib/enquiryStore";

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const MAX_FIELD_LENGTH = 2_000;
// The details box holds a whole brief. Same figure as MAX_DETAILS in ContactForm.tsx.
const MAX_MESSAGE_LENGTH = 8_000;
// An enquiry whose human check did not pass is still accepted (see the
// handler), but only from a page that was open at least this long.
const MIN_UNVERIFIED_FORM_MS = 3_000;
// How long the mail server may take to connect, to greet, or to stay silent.
const MAIL_STEP_TIMEOUT_MS = 4_000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(ip);
  if (!record || now > record.resetTime) {
    rateLimitStore.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (record.count >= MAX_REQUESTS_PER_WINDOW) return false;
  record.count++;
  return true;
}

function clean(value: unknown, fallback = "", maxLength = MAX_FIELD_LENGTH): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLength);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  // A slow answer from Cloudflare counts as "not passed" (the enquiry is then
  // delivered marked unverified) instead of timing the whole send out.
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), 4_000);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: giveUp.signal,
    });
    const data = await response.json();
    return data.success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const rawBody = JSON.parse(event.body || "{}");
    const attribution = typeof rawBody.attribution === "object" && rawBody.attribution ? rawBody.attribution : {};
    const name = clean(rawBody.name);
    const email = clean(rawBody.email);
    const phone = clean(rawBody.phone);
    const company = clean(rawBody.company);
    const contactPreference = clean(rawBody.contact_preference);
    const eventDate = clean(rawBody.event_date);
    const eventDateTbc = rawBody.event_date_tbc === true;
    const venue = clean(rawBody.venue);
    const eventType = clean(rawBody.event_type);
    const audienceSize = clean(rawBody.audience_size);
    const servicesNeeded = clean(rawBody.services_needed);
    const budgetRange = clean(rawBody.budget_range);
    const decisionDeadline = clean(rawBody.decision_deadline);
    const leadSource = clean(rawBody.lead_source);
    const formContext = clean(rawBody.form_context, "General enquiry");
    const message = clean(rawBody.message, "", MAX_MESSAGE_LENGTH);
    const honeypot = clean(rawBody.honeypot);
    const turnstileToken = clean(rawBody.turnstileToken);

    if (honeypot) {
      return { statusCode: 200, body: JSON.stringify({ success: true }) };
    }

    const clientIp = event.headers["x-forwarded-for"]?.split(",")[0]?.trim() || event.headers["client-ip"] || "unknown";
    if (!checkRateLimit(clientIp)) {
      return { statusCode: 429, body: JSON.stringify({ error: "Too many requests. Please try again later." }) };
    }

    // Checked before the human check, because that check uses up its token:
    // a visitor who fixes a typo must not come back with a spent one.
    if (!message) {
      return { statusCode: 400, body: JSON.stringify({ error: "Please add a few details about what you need." }) };
    }
    if (!email && !phone) {
      return { statusCode: 400, body: JSON.stringify({ error: "Please add an email address or a phone number so we can reply." }) };
    }
    const emailRegex = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
    if (email && !emailRegex.test(email)) {
      return { statusCode: 400, body: JSON.stringify({ error: "Invalid email address" }) };
    }

    // The human check must never cost a real enquiry (owner, 8 Dec 2026). When
    // it has not passed, the enquiry is still sent and the email says so, as
    // long as the page itself reported the state of its check and had been
    // open for a few seconds. Posts that carry neither (the old form, or a
    // script posting straight to this address) are refused as before.
    let humanCheck = "Not set up";
    if (process.env.TURNSTILE_SECRET_KEY) {
      if (turnstileToken && (await verifyTurnstile(turnstileToken, clientIp))) {
        humanCheck = "Passed";
      } else {
        const reported = clean(rawBody.captcha_status).replace(/[^a-z0-9_]/gi, "").slice(0, 40);
        const elapsedMs = typeof rawBody.elapsed_ms === "number" ? rawBody.elapsed_ms : 0;
        if (!reported || elapsedMs < MIN_UNVERIFIED_FORM_MS) {
          return {
            statusCode: 400,
            body: JSON.stringify({ error: turnstileToken ? "CAPTCHA verification failed" : "CAPTCHA verification required" }),
          };
        }
        humanCheck = `NOT passed (${turnstileToken ? "token refused" : "no token"}; the page reported: ${reported})`;
      }
    }
    const unverified = humanCheck.startsWith("NOT");

    const landingPage = clean(attribution.landing_page);
    const referrer = clean(attribution.referrer);
    const firstLandingPage = clean(attribution.first_landing_page);
    const firstReferrer = clean(attribution.first_referrer);
    const firstTouchAt = clean(attribution.first_touch_at);
    const utmSource = clean(attribution.utm_source);
    const utmMedium = clean(attribution.utm_medium);
    const utmCampaign = clean(attribution.utm_campaign);
    const utmContent = clean(attribution.utm_content);
    const utmTerm = clean(attribution.utm_term);
    const gclid = clean(attribution.gclid);
    const msclkid = clean(attribution.msclkid);
    // Worked out here from the referrer and UTM values, so the label does not
    // depend on what the browser sent.
    const aiSource = detectAiSource([referrer, firstReferrer], utmSource);

    // Saved before the email is tried, so a mail fault cannot lose the enquiry
    // (owner, 9 Dec 2026). A fault in saving never stops the email.
    const enquiryId = randomUUID();
    const store = enquiryStore(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY);
    const saved = store
      ? await saveEnquiry(store, {
          id: enquiryId,
          name,
          email,
          phone,
          company,
          event_date: eventDateTbc ? "Not confirmed yet" : eventDate,
          event_type: eventType,
          venue,
          audience_size: audienceSize,
          services: servicesNeeded.split(/,\s*/).filter(Boolean),
          budget_range: budgetRange,
          message,
          details: {
            contact_preference: contactPreference,
            decision_deadline: decisionDeadline,
            lead_source: leadSource,
            form_context: formContext,
            human_check: humanCheck,
            ai_source: aiSource,
            landing_page: landingPage,
            referrer,
            first_landing_page: firstLandingPage,
            first_referrer: firstReferrer,
            first_touch_at: firstTouchAt,
            utm_source: utmSource,
            utm_medium: utmMedium,
            utm_campaign: utmCampaign,
            utm_content: utmContent,
            utm_term: utmTerm,
            gclid,
            msclkid,
          },
        })
      : false;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      // A mail server that hangs must fail here, while there is still time to
      // mark the saved copy "not emailed" and tell the visitor. Left at
      // nodemailer's defaults (30 seconds and more) the function was simply
      // stopped mid-wait and nothing recorded the failure.
      connectionTimeout: MAIL_STEP_TIMEOUT_MS,
      greetingTimeout: MAIL_STEP_TIMEOUT_MS,
      socketTimeout: MAIL_STEP_TIMEOUT_MS,
    });

    const display = (value: string, fallback = "Not provided") => value || fallback;
    // Questions the one-page form no longer asks: shown only when answered.
    const optional = (label: string, value: string): string[][] => (value ? [[label, value]] : []);
    const row = (label: string, value: string) =>
      `<tr><td style="padding:8px;font-weight:bold;border-bottom:1px solid #eee;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:8px;border-bottom:1px solid #eee;overflow-wrap:anywhere">${escapeHtml(value)}</td></tr>`;

    const eventDateDisplay = eventDateTbc ? "Not confirmed yet" : display(eventDate, "Not given");
    const rows: string[][] = [
      ["Name", display(name, "Not given")], ["Email", display(email, "Not given")], ["Phone", display(phone, "Not given")],
      ...optional("Company", company), ...optional("Preferred Response", contactPreference),
      ["Event Date", eventDateDisplay], ...optional("Event Type", eventType),
      ["Services Needed", display(servicesNeeded, "Not chosen")], ["Venue / Town", display(venue, "Not given")],
      ...optional("Audience Size", audienceSize), ...optional("Budget Range", budgetRange),
      ...optional("Quote / Decision Deadline", decisionDeadline), ...optional("Stated Lead Source", leadSource),
      ...(aiSource ? [["AI source", aiSource]] : []),
      ["Human check", humanCheck],
      ["Saved on website", saved ? "Yes (admin, Website enquiries)" : "Not confirmed, treat this email as the only copy"],
      ["Form Context", formContext], ["Submitting Page", display(landingPage, "Unavailable")],
      ["Referrer", display(referrer, "Unavailable")], ["First Landing Page", display(firstLandingPage, "Unavailable")],
      ["First Referrer", display(firstReferrer, "Unavailable")], ["First Touch At", display(firstTouchAt, "Unavailable")],
      ["UTM Source", display(utmSource, "None")], ["UTM Medium", display(utmMedium, "None")],
      ["UTM Campaign", display(utmCampaign, "None")], ["UTM Content", display(utmContent, "None")],
      ["UTM Term", display(utmTerm, "None")], ["Google Click ID", display(gclid, "None")],
      ["Microsoft Click ID", display(msclkid, "None")],
    ];

    const htmlContent = `
<h2 style="font-family:sans-serif">New Event Enquiry</h2>
<table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px">
  ${rows.map(([label, value]) => row(label, value)).join("\n  ")}
</table>
<h3 style="font-family:sans-serif;margin-top:24px">Event Details</h3>
<p style="font-family:sans-serif;white-space:pre-wrap">${escapeHtml(message).replace(/\n/g, "<br/>")}</p>`;

    const textContent = [
      "New Event Enquiry", "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "", "Event Details:", message,
    ].join("\n");

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: process.env.EMAIL_TO,
        subject: `New Enquiry from ${name || "a website visitor"}${eventType || servicesNeeded ? ` — ${eventType || servicesNeeded}` : ""}${unverified ? " (human check not passed)" : ""}`,
        text: textContent,
        html: htmlContent,
        ...(email ? { replyTo: email } : {}),
      });
    } catch (error) {
      // The visitor is still told it failed, so they phone or email instead;
      // the saved copy is marked so the admin page shows it was never emailed.
      if (store && saved) await markEnquiryEmail(store, enquiryId, false);
      throw error;
    }
    if (store && saved) await markEnquiryEmail(store, enquiryId, true);

    return { statusCode: 200, body: JSON.stringify({ success: true }) };
  } catch (error) {
    console.error("Contact form error:", error);
    return { statusCode: 500, body: JSON.stringify({ error: "Failed to send message" }) };
  }
};
