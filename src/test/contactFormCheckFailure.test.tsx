import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The human check (Cloudflare Turnstile) can fail in a visitor's browser. The
// form must then say so, keep what was typed, offer another way to reach us,
// and record the reason, instead of leaving a greyed-out button.

type WidgetOptions = {
  callback: (token: string) => void;
  "error-callback"?: (code?: string | number) => boolean | void;
  "timeout-callback"?: () => void;
};

async function renderFormAtStepThree() {
  vi.resetModules();
  vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "test-site-key");

  let options: WidgetOptions | undefined;
  let widgets = 0;
  const reset = vi.fn();
  const remove = vi.fn();
  const renderWidget = vi.fn((_element: HTMLElement, widgetOptions: WidgetOptions) => {
    options = widgetOptions;
    widgets += 1;
    return `widget-${widgets}`;
  });
  window.turnstile = { render: renderWidget, reset, remove };

  const { ContactForm } = await import("@/components/site/ContactForm");
  render(<ContactForm formContext="LED Video Walls" />);

  fireEvent.change(screen.getByLabelText("Name *"), { target: { value: "Laura" } });
  fireEvent.change(screen.getByLabelText("Email *"), { target: { value: "laura@example.ie" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.change(screen.getByLabelText("Event type *"), { target: { value: "Festival / Outdoor" } });
  fireEvent.change(screen.getByLabelText("Venue or town *"), { target: { value: "Mullingar" } });
  fireEvent.click(screen.getByLabelText("Date not confirmed yet"));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  if (!options) throw new Error("The human check was not rendered on step 3");
  return { options, reset, remove, renderWidget, latestOptions: () => options as WidgetOptions };
}

describe("quote form when the human check fails", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/contact/");
    window.gtag = vi.fn();
    window.clarity = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    delete window.turnstile;
  });

  it("shows nothing extra while the check is working", async () => {
    await renderFormAtStepThree();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("explains the failure, offers phone and email, and records the reason once", async () => {
    const { options } = await renderFormAtStepThree();

    let handled: boolean | void;
    act(() => {
      handled = options["error-callback"]?.("300030");
      options["error-callback"]?.("300030");
    });

    // Returning true tells Cloudflare the error was dealt with, so it does not
    // also throw a script error on the page.
    expect(handled).toBe(true);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("The security check didn't complete");
    expect(screen.getByRole("link", { name: /Call \+353 86 352 0476/ })).toHaveAttribute("href", "tel:+353863520476");
    expect(screen.getByRole("button", { name: /Email these details instead/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeDisabled();

    // What was typed must not be written into the page, where a session
    // recording could pick it up.
    expect(alert.innerHTML).not.toContain("laura");

    const reported = vi.mocked(window.clarity!).mock.calls.filter(
      ([kind, name]) => kind === "event" && name === "quote_form_captcha_error",
    );
    expect(reported).toHaveLength(1);
    expect(window.clarity).toHaveBeenCalledWith("set", "captcha_error", "300030");
  });

  it("clears the message when the check then passes", async () => {
    const { options } = await renderFormAtStepThree();

    act(() => { options["timeout-callback"]?.(); });
    expect(screen.getByRole("alert")).toBeInTheDocument();

    act(() => { options.callback("token-123"); });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeEnabled();
  });

  it("runs the check again from the Try again button", async () => {
    const { options, reset } = await renderFormAtStepThree();

    act(() => { options["error-callback"]?.("600010"); });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(reset).toHaveBeenCalledWith("widget-1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("asks for a fresh check after the server refuses a send, because a token works only once", async () => {
    const { options, reset } = await renderFormAtStepThree();
    const send = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({ error: "Failed to send message" }) });
    vi.stubGlobal("fetch", send);

    fireEvent.click(screen.getByLabelText("LED Video Walls"));
    fireEvent.change(screen.getByLabelText("Event details *"), { target: { value: "Two screens for a conference" } });
    act(() => { options.callback("token-1"); });

    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Request my quote" })); });

    expect(send).toHaveBeenCalledTimes(1);
    expect(JSON.parse(send.mock.calls[0][1].body).turnstileToken).toBe("token-1");
    expect(reset).toHaveBeenCalledWith("widget-1");
    // No sending again until the new token arrives; what was typed is kept.
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeDisabled();
    expect(screen.getByLabelText("Event details *")).toHaveValue("Two screens for a conference");

    act(() => { options.callback("token-2"); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Request my quote" })); });
    expect(JSON.parse(send.mock.calls[1][1].body).turnstileToken).toBe("token-2");
  });

  it("removes the check when the visitor goes back a step and starts a clean one on return", async () => {
    const { options, remove, renderWidget, latestOptions } = await renderFormAtStepThree();

    act(() => { options.callback("token-1"); });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(remove).toHaveBeenCalledWith("widget-1");

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(renderWidget).toHaveBeenCalledTimes(2);
    // The old widget's token must not enable sending.
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    act(() => { latestOptions().callback("token-2"); });
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeEnabled();
  });

  it("stops a mistyped email on step 1", async () => {
    vi.resetModules();
    const { ContactForm } = await import("@/components/site/ContactForm");
    render(<ContactForm />);

    fireEvent.change(screen.getByLabelText("Name *"), { target: { value: "Laura" } });
    fireEvent.change(screen.getByLabelText("Email *"), { target: { value: "laura@gmail" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText("Name *")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email *"), { target: { value: " laura@gmail.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText("Event type *")).toBeInTheDocument();
  });

  it("builds an email holding what the visitor typed", async () => {
    const { buildEnquiryMailto } = await import("@/lib/enquiryMailto");

    const link = buildEnquiryMailto(
      {
        name: "Laura", email: "laura@example.ie", phone: "", company: "", contact_preference: "Email",
        event_date: "", event_date_tbc: true, venue: "Mullingar", event_type: "Festival / Outdoor",
        audience_size: "", budget_range: "", decision_deadline: "", lead_source: "",
        message: "Two stages & a screen", honeypot: "",
      },
      ["LED Video Walls", "Lighting Design"],
      "LED Video Walls",
    );

    expect(link.startsWith("mailto:info@eventsound.ie?subject=Quote%20request%20from%20Laura&body=")).toBe(true);
    const body = decodeURIComponent(link.split("&body=")[1]);
    expect(body).toContain("Name: Laura");
    expect(body).toContain("Event date: Not confirmed yet");
    expect(body).toContain("Services needed: LED Video Walls, Lighting Design");
    expect(body).toContain("Event details:\nTwo stages & a screen");
    expect(body).not.toContain("Phone:");
  });
});
