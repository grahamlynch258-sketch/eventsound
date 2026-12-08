import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, Loader2, Mail, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import { captureLeadAttribution } from "@/lib/leadAttribution";
import { buildEnquiryMailto, type QuoteFormValues } from "@/lib/enquiryMailto";
import { trackConversion, trackEvent } from "@/utils/trackConversion";

// The quote form: one page, as few questions as will let us reply.
//
// Two rules it is built around (owner, 8 Dec 2026, after a visitor was stopped
// on the last step of the old three-step form and left):
//   1. Only the event date and the details are required, plus one way to
//      reach the visitor (email or phone).
//   2. The human check (Cloudflare Turnstile) never stops a send. If it has
//      not passed, the enquiry goes anyway and the server marks the email.
//      If the send itself fails, the visitor keeps what they typed and is
//      offered email and phone instead.

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";

// How long a send waits for a check that is still running before going without it.
const CHECK_WAIT_MS = 3000;

// How many times (every 200 ms) to look for Cloudflare's script before giving up.
const SCRIPT_LOOKS = 75;

const EMPTY: QuoteFormValues = {
  name: "",
  email: "",
  phone: "",
  need: "",
  event_date: "",
  event_date_tbc: false,
  venue: "",
  message: "",
  honeypot: "",
};

// Kept the same as MAX_MESSAGE_LENGTH in netlify/functions/contact.ts, so
// nothing a visitor can type is cut off on the way.
const MAX_DETAILS = 8000;

const NOT_SURE = "Not sure yet";

// The site's own service names, so the list promises nothing new.
const NEED_OPTIONS = [
  "AV Equipment & Production",
  "Conference AV & Full Production",
  "Sound / PA Systems",
  "LED Video Walls",
  "LED Screens & TVs",
  "Lighting Design",
  "Staging & Drape",
  "Video Production & Streaming",
  "Virtual / Hybrid Events",
];

// Kept the same as the test in netlify/functions/contact.ts.
const EMAIL_SHAPE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

// One shared empty list. A fresh `[]` as the default would be a new value on
// every render and restart the effects below each time (an endless redraw on
// pages that use the form without a preselected service).
const NO_SERVICES: string[] = [];

type FieldErrors = Partial<Record<"event_date" | "message" | "contact", string>>;

// Where the human check stands: "off" (no site key), "not_loaded" (Cloudflare's
// script has not arrived), "pending", "passed", or the reason it failed.
type CheckStatus = string;

interface ContactFormProps {
  defaultServices?: string[];
  formContext?: string;
}

export function ContactForm({ defaultServices = NO_SERVICES, formContext = "General enquiry" }: ContactFormProps) {
  // Pages pass the preselected service as a new array on each of their own
  // renders, so compare by content, not by identity.
  const presetKey = defaultServices.filter(Boolean).join("\n");
  const presetServices = useMemo(() => (presetKey ? presetKey.split("\n") : []), [presetKey]);
  const presetNeed = presetServices[0] ?? "";

  const [form, setForm] = useState<QuoteFormValues>({ ...EMPTY, need: presetNeed });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [started, setStarted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sendProblem, setSendProblem] = useState("");

  const turnstileRef = useRef<HTMLDivElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | undefined>(undefined);
  const tokenRef = useRef("");
  const checkStatus = useRef<CheckStatus>(TURNSTILE_SITE_KEY ? "not_loaded" : "off");
  const reportedCheckFailures = useRef(new Set<string>());
  const mountedAt = useRef(Date.now());
  const startedAt = useRef(0);
  const needTouched = useRef(false);
  const submittedRef = useRef(false);
  const abandonedRef = useRef(false);
  const formContextRef = useRef(formContext);
  formContextRef.current = formContext;

  const needOptions = useMemo(
    () => Array.from(new Set([...NEED_OPTIONS, ...presetServices, NOT_SURE])),
    [presetServices],
  );

  // A page can change its preselected service (the contact page reads it from
  // the address). Follow it until the visitor has chosen for themselves.
  useEffect(() => {
    if (needTouched.current) return;
    setForm((previous) => (previous.need === presetNeed ? previous : { ...previous, need: presetNeed }));
  }, [presetNeed]);

  useEffect(() => {
    trackEvent("quote_form_view", { form_context: formContext });
  }, [formContext]);

  useEffect(() => {
    const reportAbandonment = () => {
      if (!startedAt.current || submittedRef.current || abandonedRef.current) return;
      abandonedRef.current = true;
      trackEvent("quote_form_abandon", { form_context: formContextRef.current });
    };

    window.addEventListener("pagehide", reportAbandonment);
    return () => {
      window.removeEventListener("pagehide", reportAbandonment);
      reportAbandonment();
    };
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    const scriptId = "turnstile-script";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }, []);

  // The check starts when the visitor starts the form, so it has normally
  // passed by the time they press send, and pages are not checked for
  // visitors who never touch the form.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !started || submitted) return;

    // With no error handler Cloudflare throws a script error on every retry.
    // Each distinct reason is reported once: it retries on its own, so the
    // same failure can come back many times.
    const checkFailure = (reason: string) => {
      tokenRef.current = "";
      checkStatus.current = reason;
      if (!reportedCheckFailures.current.has(reason)) {
        reportedCheckFailures.current.add(reason);
        trackEvent("quote_form_captcha_error", { form_context: formContextRef.current, captcha_error: reason });
      }
    };

    const renderWidget = () => {
      if (turnstileRef.current && window.turnstile && turnstileRef.current.childElementCount === 0) {
        checkStatus.current = "pending";
        try {
          turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
            sitekey: TURNSTILE_SITE_KEY,
            // Shows nothing unless Cloudflare needs the visitor to tick a box.
            appearance: "interaction-only",
            callback: (token: string) => {
              tokenRef.current = token;
              checkStatus.current = "passed";
            },
            "expired-callback": () => {
              tokenRef.current = "";
              checkStatus.current = "pending";
            },
            "error-callback": (code?: string | number) => {
              checkFailure(`failed_${String(code ?? "unknown")}`);
              return true; // handled here, so Cloudflare does not also throw
            },
            "timeout-callback": () => checkFailure("timeout"),
            "unsupported-callback": () => checkFailure("unsupported"),
          });
        } catch {
          // Cloudflare can refuse to draw the widget at all (a bad key, a
          // detached box). Thrown from an effect that would blank the page.
          checkFailure("failed_render");
        }
      }
    };

    // Cloudflare's script loads on its own schedule; look for it for a while,
    // then stop. A send without it goes as "not_loaded".
    let interval: ReturnType<typeof setInterval> | undefined;
    let looks = 0;
    if (window.turnstile) {
      renderWidget();
    } else {
      interval = setInterval(() => {
        looks += 1;
        if (window.turnstile) {
          clearInterval(interval);
          renderWidget();
        } else if (looks >= SCRIPT_LOOKS) {
          clearInterval(interval);
        }
      }, 200);
    }

    return () => {
      if (interval) clearInterval(interval);
      const widgetId = turnstileWidgetId.current;
      turnstileWidgetId.current = undefined;
      tokenRef.current = "";
      if (widgetId !== undefined) {
        try {
          window.turnstile?.remove(widgetId);
        } catch {
          // Already gone.
        }
      }
    };
  }, [started, submitted]);

  // The form is much taller than the thank-you panel that replaces it, so
  // without this the panel ends up above the screen and the visitor sees no
  // sign that the enquiry went. Bring it into view and move focus to it.
  useEffect(() => {
    const panel = thanksRef.current;
    if (!submitted || !panel) return;
    panel.scrollIntoView?.({ block: "center" });
    panel.focus({ preventScroll: true });
  }, [submitted]);

  const set = (field: "name" | "email" | "phone" | "venue" | "message" | "event_date" | "honeypot") => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm((previous) => ({ ...previous, [field]: event.target.value }));
    const errorKey = field === "email" || field === "phone" ? "contact" : field;
    setErrors((previous) => (errorKey in previous ? { ...previous, [errorKey]: undefined } : previous));
  };

  const markStarted = () => {
    if (startedAt.current) return;
    startedAt.current = Date.now();
    setStarted(true);
    trackEvent("quote_form_start", { form_context: formContext });
  };

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (!form.event_date && !form.event_date_tbc) {
      found.event_date = "Please add the event date, or tick the box if it is not confirmed yet.";
    }
    if (!form.message.trim()) {
      found.message = "Please tell us a little about what you need.";
    }
    const email = form.email.trim();
    if (!email && !form.phone.trim()) {
      found.contact = "Please add an email address or a phone number so we can reply.";
    } else if (email && !EMAIL_SHAPE.test(email)) {
      found.contact = "That email address doesn't look complete. Please check it.";
    }
    return found;
  };

  // A send waits a moment for a check that is still running, then goes anyway.
  const waitForCheck = async () => {
    const giveUpAt = Date.now() + CHECK_WAIT_MS;
    while (!tokenRef.current && checkStatus.current === "pending" && Date.now() < giveUpAt) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  };

  // The server can check a token only once, so every send needs a new one.
  const renewCheck = () => {
    tokenRef.current = "";
    if (turnstileWidgetId.current === undefined) return;
    try {
      window.turnstile?.reset(turnstileWidgetId.current);
      checkStatus.current = "pending";
    } catch {
      // The next send goes without it and is marked on the server.
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    markStarted();

    const found = validate();
    setErrors(found);
    const invalid = Object.keys(found) as (keyof FieldErrors)[];
    if (invalid.length > 0) {
      trackEvent("quote_form_validation_error", { form_context: formContext, field_group: invalid.join("+") });
      const firstField = { event_date: "event_date", message: "message", contact: "email" }[invalid[0]];
      document.getElementById(firstField)?.focus();
      return;
    }

    setSubmitting(true);
    setSendProblem("");
    trackEvent("quote_form_submit_attempt", { form_context: formContext });

    let problem = "";
    let status: string | number = "network";
    try {
      if (TURNSTILE_SITE_KEY) await waitForCheck();
      const humanCheck = tokenRef.current ? "passed" : checkStatus.current;

      const response = await fetch("/.netlify/functions/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          event_date: form.event_date,
          event_date_tbc: form.event_date_tbc,
          venue: form.venue,
          services_needed: form.need,
          message: form.message,
          honeypot: form.honeypot,
          form_context: formContext,
          attribution: captureLeadAttribution(),
          turnstileToken: tokenRef.current,
          captcha_status: humanCheck,
          elapsed_ms: Date.now() - (startedAt.current || mountedAt.current),
        }),
      });

      if (response.ok) {
        trackEvent("quote_form_submit", { form_context: formContext, human_check: humanCheck });
        trackConversion("QUOTE_FORM");
        submittedRef.current = true;
        setSubmitted(true);
        setForm(EMPTY);
        return;
      }

      status = response.status;
      const data = await response.json().catch(() => ({}));
      problem = typeof data.error === "string" && data.error ? data.error : "Something went wrong on our side.";
    } catch {
      problem = "We couldn't reach our server. Please check your connection.";
    } finally {
      setSubmitting(false);
    }

    trackEvent("quote_form_submit_error", { form_context: formContext, status });
    setSendProblem(problem);
    renewCheck();
  };

  if (submitted) {
    return (
      <div ref={thanksRef} tabIndex={-1} className="scroll-mt-28 rounded-xl border border-border/50 bg-card p-8 text-center outline-none" role="status">
        <CheckCircle className="mx-auto mb-4 h-12 w-12 text-green-500" />
        <h3 className="mb-2 text-xl font-semibold">Enquiry received</h3>
        <p className="text-muted-foreground">Our team will review the brief and normally reply within 24 hours with the next practical step.</p>
        <a href={`tel:${siteConfig.phone}`} className="mt-5 inline-flex items-center gap-2 font-semibold text-accent hover:underline">
          <Phone className="h-4 w-4" /> Need to speak sooner? Call {siteConfig.phoneDisplay}
        </a>
      </div>
    );
  }

  const selectClass = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";
  const errorClass = "text-sm font-medium text-destructive";

  return (
    <form onSubmit={handleSubmit} onFocusCapture={markStarted} className="space-y-5" noValidate data-clarity-mask="true">
      <input type="text" name="honeypot" value={form.honeypot} onChange={set("honeypot")} tabIndex={-1} aria-hidden="true" className="hidden" />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="event_date">Event date *</Label>
          <Input
            id="event_date"
            name="event_date"
            type="date"
            value={form.event_date}
            onChange={set("event_date")}
            disabled={form.event_date_tbc}
            aria-invalid={errors.event_date ? true : undefined}
            aria-describedby={errors.event_date ? "event_date_error" : undefined}
          />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={form.event_date_tbc}
              onChange={(event) => {
                setForm((previous) => ({ ...previous, event_date_tbc: event.target.checked, event_date: event.target.checked ? "" : previous.event_date }));
                setErrors((previous) => ({ ...previous, event_date: undefined }));
              }}
            />{" "}
            Date not confirmed yet
          </label>
          {errors.event_date && <p id="event_date_error" className={errorClass}>{errors.event_date}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="need">What do you need?</Label>
          <select
            id="need"
            name="need"
            value={form.need}
            onChange={(event) => {
              needTouched.current = true;
              setForm((previous) => ({ ...previous, need: event.target.value }));
            }}
            className={selectClass}
          >
            <option value="">Select an option…</option>
            {needOptions.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Details *</Label>
        <Textarea
          id="message"
          name="message"
          rows={5}
          value={form.message}
          onChange={set("message")}
          placeholder="What is the event and what would you like us to supply? Timings, audience size and anything already confirmed all help."
          maxLength={MAX_DETAILS}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "message_error" : undefined}
        />
        {errors.message && <p id="message_error" className={errorClass}>{errors.message}</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" value={form.name} onChange={set("name")} autoComplete="name" /></div>
        <div className="space-y-2"><Label htmlFor="venue">Venue or town</Label><Input id="venue" name="venue" value={form.venue} onChange={set("venue")} /></div>
      </div>

      <fieldset className="space-y-2" aria-describedby={errors.contact ? "contact_error" : undefined}>
        <legend className="text-sm text-muted-foreground">How can we reach you? Email or phone, whichever you prefer. *</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={errors.contact ? true : undefined} aria-describedby={errors.contact ? "contact_error" : undefined} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={errors.contact ? true : undefined} aria-describedby={errors.contact ? "contact_error" : undefined} />
          </div>
        </div>
        {errors.contact && <p id="contact_error" className={errorClass}>{errors.contact}</p>}
      </fieldset>

      {TURNSTILE_SITE_KEY && <div ref={turnstileRef} className="flex justify-center empty:hidden" />}

      {sendProblem && (
        <div role="alert" data-clarity-unmask="true" className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <p className="font-semibold text-foreground">Sorry, your enquiry didn't send.</p>
          <p className="mt-1 text-muted-foreground">
            {sendProblem} Your details are still here: you can try again, or send them to us directly at {siteConfig.email}.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* A button, not a link: the address is built on click so the
                visitor's details never sit in the page for Clarity to record. */}
            <button
              type="button"
              onClick={() => {
                trackEvent("quote_form_fallback", { form_context: formContext, fallback: "email" });
                window.location.href = buildEnquiryMailto(form, formContext);
              }}
              className="inline-flex items-center gap-2 font-semibold text-accent hover:underline"
            >
              <Mail className="h-4 w-4" /> Email these details instead
            </button>
            <a
              href={`tel:${siteConfig.phone}`}
              onClick={() => trackEvent("quote_form_fallback", { form_context: formContext, fallback: "phone" })}
              className="inline-flex items-center gap-2 font-semibold text-accent hover:underline"
            >
              <Phone className="h-4 w-4" /> Call {siteConfig.phoneDisplay}
            </a>
          </div>
        </div>
      )}

      <div className="flex justify-end pt-1">
        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {submitting ? "Sending…" : sendProblem ? "Try again" : "Request my quote"}
        </Button>
      </div>

      <p className="text-center text-xs text-muted-foreground">No mailing list. Your details are used only to respond to this enquiry.</p>
    </form>
  );
}
