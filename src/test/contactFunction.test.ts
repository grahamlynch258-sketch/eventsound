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

describe("contact function", () => {
  beforeEach(() => sendMail.mockClear());

  it("includes qualification and attribution data in a mocked enquiry email", async () => {
    const result = await handler({
      httpMethod: "POST",
      headers: { "x-forwarded-for": "203.0.113.42" },
      body: JSON.stringify({
        name: "Laura Test",
        email: "laura@example.ie",
        phone: "012345678",
        contact_preference: "Phone call",
        event_type: "Festival / Outdoor",
        event_date_tbc: true,
        venue: "Mullingar",
        services_needed: "Sound / PA Systems, Lighting Design",
        budget_range: "€3,000 - €5,000",
        decision_deadline: "2026-08-14",
        lead_source: "Google / search engine",
        form_context: "Lighting Design",
        message: "Five-piece band <script>alert('x')</script>",
        attribution: {
          landing_page: "https://eventsound.ie/services/lighting-design/",
          first_landing_page: "https://eventsound.ie/?utm_source=google",
          utm_source: "google",
          utm_campaign: "lighting-hire",
          gclid: "mock-click-id",
        },
      }),
    } as never, {} as never, () => undefined) as { statusCode: number };

    expect(result.statusCode).toBe(200);
    expect(sendMail).toHaveBeenCalledOnce();

    const message = sendMail.mock.calls[0][0];
    expect(message.text).toContain("Preferred Response: Phone call");
    expect(message.text).toContain("Submitting Page: https://eventsound.ie/services/lighting-design/");
    expect(message.text).toContain("UTM Campaign: lighting-hire");
    expect(message.text).toContain("Google Click ID: mock-click-id");
    expect(message.html).toContain("&lt;script&gt;");
    expect(message.html).not.toContain("<script>");
  });

  function enquiry(attribution: Record<string, string>) {
    return {
      httpMethod: "POST",
      headers: { "x-forwarded-for": "203.0.113.43" },
      body: JSON.stringify({
        name: "Laura Test",
        email: "laura@example.ie",
        event_type: "Conference",
        event_date_tbc: true,
        venue: "Dublin",
        services_needed: "Sound / PA Systems",
        form_context: "Contact page",
        message: "Conference for 120 people",
        attribution,
      }),
    } as never;
  }

  it("adds an AI source line when the enquiry came from an AI assistant", async () => {
    const result = await handler(enquiry({ referrer: "https://chatgpt.com/", utm_source: "chatgpt.com" }), {} as never, () => undefined) as { statusCode: number };
    expect(result.statusCode).toBe(200);
    const message = sendMail.mock.calls[0][0];
    expect(message.text).toContain("AI source: ChatGPT");
    expect(message.html).toContain("AI source");
  });

  function post(ip: string, body: Record<string, unknown>) {
    return handler({ httpMethod: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) } as never, {} as never, () => undefined) as Promise<{ statusCode: number; body: string }>;
  }

  describe("the one-page form", () => {
    it("accepts an enquiry with only details, a date answer and a phone number", async () => {
      const result = await post("203.0.113.50", { phone: "086 000 0000", event_date_tbc: true, message: "PA for a parish hall" });
      expect(result.statusCode).toBe(200);

      const message = sendMail.mock.calls[0][0];
      expect(message.subject).toBe("New Enquiry from a website visitor");
      expect(message.replyTo).toBeUndefined();
      expect(message.text).toContain("Name: Not given");
      expect(message.text).toContain("Phone: 086 000 0000");
      expect(message.text).toContain("Event Date: Not confirmed yet");
      // Questions the form no longer asks do not clutter the email.
      expect(message.text).not.toContain("Budget Range");
      expect(message.text).not.toContain("Preferred Response");
    });

    it("puts what they need in the subject and replies to their email", async () => {
      await post("203.0.113.51", { name: "Laura", email: "laura@example.ie", event_date: "2027-03-12", services_needed: "LED Video Walls", message: "Stage screen" });
      const message = sendMail.mock.calls[0][0];
      expect(message.subject).toBe("New Enquiry from Laura — LED Video Walls");
      expect(message.replyTo).toBe("laura@example.ie");
      expect(message.text).toContain("Event Date: 2027-03-12");
    });

    it("keeps a long brief whole", async () => {
      await post("203.0.113.53", { phone: "086 000 0000", message: `${"a".repeat(5000)} END` });
      expect(sendMail.mock.calls[0][0].text).toContain(" END");
    });

    it("refuses an email field carrying more than one address", async () => {
      const result = await post("203.0.113.54", { email: "a@b.ie,x@y.ie", message: "Hello" });
      expect(result.statusCode).toBe(400);
    });

    it("refuses an enquiry nobody could reply to, or with nothing in it", async () => {
      expect((await post("203.0.113.52", { name: "Laura", message: "Hello" })).statusCode).toBe(400);
      expect((await post("203.0.113.52", { email: "laura@example.ie" })).statusCode).toBe(400);
      expect((await post("203.0.113.52", { email: "laura@gmail", message: "Hello" })).statusCode).toBe(400);
      expect(sendMail).not.toHaveBeenCalled();
    });
  });

  describe("when the human check is switched on", () => {
    const cloudflareSays = (success: boolean) =>
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ success }) }));

    beforeEach(() => vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret"));
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    });

    const enquiryBody = { email: "laura@example.ie", event_date_tbc: true, message: "Conference for 120" };

    it("marks a passed check in the email", async () => {
      cloudflareSays(true);
      const result = await post("203.0.113.60", { ...enquiryBody, turnstileToken: "good-token", captcha_status: "passed", elapsed_ms: 20000 });
      expect(result.statusCode).toBe(200);
      const message = sendMail.mock.calls[0][0];
      expect(message.text).toContain("Human check: Passed");
      expect(message.subject).not.toContain("human check");
    });

    it("still delivers an enquiry whose check failed in the visitor's browser, and says so", async () => {
      cloudflareSays(false);
      const result = await post("203.0.113.61", { ...enquiryBody, turnstileToken: "", captcha_status: "failed_300030", elapsed_ms: 20000 });
      expect(result.statusCode).toBe(200);
      const message = sendMail.mock.calls[0][0];
      expect(message.subject).toContain("New Enquiry from a website visitor");
      expect(message.subject).toContain("(human check not passed)");
      expect(message.text).toContain("Human check: NOT passed (no token; the page reported: failed_300030)");
    });

    it("still delivers when Cloudflare refuses the token", async () => {
      cloudflareSays(false);
      const result = await post("203.0.113.62", { ...enquiryBody, turnstileToken: "spent-token", captcha_status: "passed", elapsed_ms: 20000 });
      expect(result.statusCode).toBe(200);
      expect(sendMail.mock.calls[0][0].text).toContain("Human check: NOT passed (token refused; the page reported: passed)");
    });

    it("refuses a bare post with no token and no report from the page, as before", async () => {
      cloudflareSays(false);
      const result = await post("203.0.113.63", enquiryBody);
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body).error).toBe("CAPTCHA verification required");
      expect(sendMail).not.toHaveBeenCalled();
    });

    it("refuses an unverified post sent within moments of the page opening", async () => {
      cloudflareSays(false);
      const result = await post("203.0.113.64", { ...enquiryBody, captcha_status: "not_loaded", elapsed_ms: 400 });
      expect(result.statusCode).toBe(400);
      expect(sendMail).not.toHaveBeenCalled();
    });

    it("checks the fields before spending the token", async () => {
      const cloudflare = vi.fn().mockResolvedValue({ json: async () => ({ success: true }) });
      vi.stubGlobal("fetch", cloudflare);
      const result = await post("203.0.113.65", { email: "laura@gmail", message: "Hello", turnstileToken: "good-token" });
      expect(result.statusCode).toBe(400);
      expect(cloudflare).not.toHaveBeenCalled();
    });
  });

  it("leaves the AI source line out for other visits", async () => {
    await handler(enquiry({ referrer: "https://www.google.com/", utm_source: "google" }), {} as never, () => undefined);
    const message = sendMail.mock.calls[0][0];
    expect(message.text).not.toContain("AI source");
    expect(message.html).not.toContain("AI source");
  });
});
