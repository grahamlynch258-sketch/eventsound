import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMail } = vi.hoisted(() => ({
  sendMail: vi.fn().mockResolvedValue({ messageId: "mock-message" }),
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: () => ({ sendMail }),
  },
}));

import { handler } from "../../netlify/functions/contact";
import { describeSource, emailState, monthlyCounts } from "@/lib/enquiryList";

type Call = { url: string; body: Record<string, unknown>; headers: Record<string, string> };

// A stand-in for the site's database. `answer` decides the HTTP status for each call.
function database(answer: (call: Call, index: number) => number | Error = () => 201) {
  const calls: Call[] = [];
  const order: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: { body: string; headers: Record<string, string> }) => {
    if (String(url).includes("challenges.cloudflare.com")) return { json: async () => ({ success: true }) };
    const call = { url: String(url), body: JSON.parse(init.body), headers: init.headers };
    calls.push(call);
    order.push(call.url.includes("/rpc/") ? "mark" : "save");
    const result = answer(call, calls.length - 1);
    if (result instanceof Error) throw result;
    return { status: result };
  }));
  return { calls, order };
}

function post(ip: string, body: Record<string, unknown>) {
  return handler({ httpMethod: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) } as never, {} as never, () => undefined) as Promise<{ statusCode: number; body: string }>;
}

const enquiry = {
  name: "Laura Test",
  email: "laura@example.ie",
  phone: "086 000 0000",
  event_date: "2027-03-12",
  venue: "Mullingar",
  services_needed: "Sound / PA Systems, Lighting Design",
  form_context: "Lighting Design",
  message: "Five-piece band\nin a marquee",
  attribution: { landing_page: "https://eventsound.ie/services/lighting-design/", referrer: "https://chatgpt.com/", utm_source: "chatgpt.com" },
};

describe("keeping a copy of every website enquiry", () => {
  beforeEach(() => {
    sendMail.mockReset();
    sendMail.mockResolvedValue({ messageId: "mock-message" });
    vi.stubEnv("VITE_SUPABASE_URL", "https://db.example.test/");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("saves the enquiry before emailing it, then records that the email went", async () => {
    const db = database();
    sendMail.mockImplementation(async () => {
      db.order.push("email");
      return { messageId: "mock-message" };
    });

    const result = await post("203.0.113.80", enquiry);
    expect(result.statusCode).toBe(200);
    expect(db.order).toEqual(["save", "email", "mark"]);

    const [save, mark] = db.calls;
    expect(save.url).toBe("https://db.example.test/rest/v1/quote_submissions");
    expect(save.headers.apikey).toBe("public-key");
    expect(save.headers.Prefer).toBe("return=minimal");
    expect(save.body).toMatchObject({
      name: "Laura Test",
      email: "laura@example.ie",
      phone: "086 000 0000",
      event_date: "2027-03-12",
      venue: "Mullingar",
      services: ["Sound / PA Systems", "Lighting Design"],
      message: "Five-piece band\nin a marquee",
      company: null,
    });
    expect(save.body.details).toMatchObject({
      form_context: "Lighting Design",
      landing_page: "https://eventsound.ie/services/lighting-design/",
      ai_source: "ChatGPT",
      human_check: "Not set up",
    });
    // Blank answers are left out, and the visitor's address is never stored.
    expect(save.body.details).not.toHaveProperty("gclid");
    expect(JSON.stringify(save.body)).not.toContain("203.0.113.80");

    expect(mark.url).toBe("https://db.example.test/rest/v1/rpc/mark_quote_email");
    expect(mark.body).toEqual({ p_id: save.body.id, p_sent: true });
    expect(sendMail.mock.calls[0][0].text).toContain("Saved on website: Yes");
  });

  it("keeps the enquiry and marks it when the email fails", async () => {
    const db = database();
    sendMail.mockRejectedValue(new Error("SMTP refused"));

    const result = await post("203.0.113.81", enquiry);
    // The visitor is still told, so they phone or email instead.
    expect(result.statusCode).toBe(500);
    expect(db.order).toEqual(["save", "mark"]);
    expect(db.calls[1].body).toEqual({ p_id: db.calls[0].body.id, p_sent: false });
  });

  it("still emails the enquiry when the database cannot be reached", async () => {
    const db = database(() => new Error("network down"));
    const result = await post("203.0.113.82", enquiry);
    expect(result.statusCode).toBe(200);
    expect(sendMail).toHaveBeenCalledOnce();
    expect(sendMail.mock.calls[0][0].text).toContain("Saved on website: No, this email is the only copy");
    // Nothing was saved, so there is nothing to mark.
    expect(db.order).toEqual(["save"]);
  });

  it("still emails the enquiry when the database refuses the row", async () => {
    const db = database(() => 503);
    const result = await post("203.0.113.83", enquiry);
    expect(result.statusCode).toBe(200);
    expect(sendMail).toHaveBeenCalledOnce();
    expect(db.order).toEqual(["save"]);
  });

  it("saves the basic fields when the database has no details column yet", async () => {
    const db = database((call) => (call.url.endsWith("/quote_submissions") && "details" in call.body ? 400 : 201));
    const result = await post("203.0.113.84", enquiry);
    expect(result.statusCode).toBe(200);
    expect(db.order).toEqual(["save", "save", "mark"]);
    expect(db.calls[1].body).not.toHaveProperty("details");
    expect(db.calls[1].body.id).toBe(db.calls[0].body.id);
    expect(db.calls[1].body.message).toBe("Five-piece band\nin a marquee");
    expect(sendMail.mock.calls[0][0].text).toContain("Saved on website: Yes");
  });

  it("delivers the enquiry even if recording the email result fails", async () => {
    database((call) => (call.url.includes("/rpc/") ? 404 : 201));
    expect((await post("203.0.113.85", enquiry)).statusCode).toBe(200);
    expect(sendMail).toHaveBeenCalledOnce();
  });

  it("saves a phone-only enquiry with the date still open", async () => {
    const db = database();
    await post("203.0.113.86", { phone: "086 000 0000", event_date_tbc: true, message: "PA for a parish hall" });
    expect(db.calls[0].body).toMatchObject({ name: "", email: "", phone: "086 000 0000", event_date: "Not confirmed yet", services: null });
  });

  it("saves nothing for a refused or spam post", async () => {
    const db = database();
    await post("203.0.113.87", { email: "laura@gmail", message: "Hello" });
    await post("203.0.113.87", { email: "laura@example.ie", message: "Hello", honeypot: "bot" });
    expect(db.calls).toHaveLength(0);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("saves nothing for a post the human check refuses, and records the check for one it lets through", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    const db = database();
    expect((await post("203.0.113.88", { email: "laura@example.ie", message: "Hello" })).statusCode).toBe(400);
    expect(db.calls).toHaveLength(0);

    await post("203.0.113.89", { email: "laura@example.ie", message: "Hello", turnstileToken: "good-token", captcha_status: "passed", elapsed_ms: 20000 });
    expect((db.calls[0].body.details as Record<string, string>).human_check).toBe("Passed");
  });

  it("only emails, as before, when the site has no database address", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    const db = database();
    expect((await post("203.0.113.90", enquiry)).statusCode).toBe(200);
    expect(db.calls).toHaveLength(0);
    expect(sendMail).toHaveBeenCalledOnce();
  });
});

describe("the admin list of saved enquiries", () => {
  const now = new Date("2026-12-09T12:00:00Z").getTime();

  it("tells an emailed enquiry from a failed one and an unconfirmed one", () => {
    expect(emailState({ email_sent: true, created_at: "2026-12-09T11:00:00Z" }, now)).toBe("sent");
    expect(emailState({ email_sent: false, created_at: "2026-12-09T11:00:00Z" }, now)).toBe("failed");
    // No answer after a few minutes: the function stopped before it could say.
    expect(emailState({ email_sent: null, created_at: "2026-12-09T11:00:00Z" }, now)).toBe("unknown");
    // Seconds old: the answer is still on its way.
    expect(emailState({ email_sent: null, created_at: "2026-12-09T11:59:30Z" }, now)).toBe("not_recorded");
    // The database has no email flag yet.
    expect(emailState({ created_at: "2026-12-09T11:00:00Z" }, now)).toBe("not_recorded");
  });

  it("lists where an enquiry came from, leaving blanks and odd values out", () => {
    expect(describeSource({ landing_page: "https://eventsound.ie/contact/", ai_source: "ChatGPT", gclid: "", extra: "ignored", referrer: 5 })).toEqual([
      ["Sent from page", "https://eventsound.ie/contact/"],
      ["AI source", "ChatGPT"],
    ]);
    expect(describeSource(undefined)).toEqual([]);
    expect(describeSource("text")).toEqual([]);
    expect(describeSource(["a"])).toEqual([]);
  });

  it("counts enquiries per month, newest first", () => {
    const rows = ["2026-12-09T10:00:00Z", "2026-12-01T10:00:00Z", "2026-11-15T10:00:00Z", "not a date"].map((created_at) => ({ created_at }));
    const counts = monthlyCounts(rows);
    expect(counts.map((m) => [m.month, m.count])).toEqual([["2026-12", 2], ["2026-11", 1]]);
    expect(counts[0].label).toContain("2026");
  });
});
