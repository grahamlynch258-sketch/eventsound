import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The one-page quote form. What must hold:
//   - only the date and the details are required, plus an email or a phone;
//   - the human check (Cloudflare Turnstile) never stops a send;
//   - if the send itself fails, the visitor keeps what they typed and is
//     offered email and phone instead.

type WidgetOptions = {
  appearance?: string;
  callback: (token: string) => void;
  "error-callback"?: (code?: string | number) => boolean | void;
  "timeout-callback"?: () => void;
};

function stubWidget() {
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
  return { reset, remove, renderWidget, options: () => options as WidgetOptions };
}

async function renderForm({ siteKey = "test-site-key", props = {} as Record<string, unknown> } = {}) {
  vi.resetModules();
  vi.stubEnv("VITE_TURNSTILE_SITE_KEY", siteKey);
  const { ContactForm } = await import("@/components/site/ContactForm");
  return render(<ContactForm {...props} />);
}

function stubSend(response: { ok: boolean; status?: number; error?: string } = { ok: true }) {
  const send = vi.fn().mockResolvedValue({
    ok: response.ok,
    status: response.status ?? (response.ok ? 200 : 500),
    json: async () => (response.error ? { error: response.error } : { success: true }),
  });
  vi.stubGlobal("fetch", send);
  return { send, sent: (call = 0) => JSON.parse(send.mock.calls[call][1].body) };
}

function fillMinimum() {
  fireEvent.focus(screen.getByLabelText("Details *"));
  fireEvent.click(screen.getByLabelText("Date not confirmed yet"));
  fireEvent.change(screen.getByLabelText("Details *"), { target: { value: "Two screens for a conference" } });
  fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "086 000 0000" } });
}

const pressSend = async (name: string | RegExp = "Request my quote") => {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
};

describe("one-page quote form", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/contact/");
    window.gtag = vi.fn();
    window.clarity = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    delete window.turnstile;
  });

  it("is a single page with no steps", async () => {
    await renderForm({ siteKey: "" });
    for (const label of ["Event date *", "What do you need?", "Details *", "Name", "Venue or town", "Email", "Phone"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Step 1 of/)).not.toBeInTheDocument();
  });

  it("sends with only a date answer, details and a phone number", async () => {
    await renderForm({ siteKey: "" });
    const { send, sent } = stubSend();

    fillMinimum();
    await pressSend();

    expect(send).toHaveBeenCalledTimes(1);
    expect(sent()).toMatchObject({ name: "", email: "", phone: "086 000 0000", event_date_tbc: true, message: "Two screens for a conference" });
    expect(screen.getByRole("status")).toHaveTextContent("Enquiry received");
  });

  it("brings the thank-you panel into view, since it is far shorter than the form it replaces", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      await renderForm({ siteKey: "" });
      stubSend();

      fillMinimum();
      expect(scrollIntoView).not.toHaveBeenCalled();
      await pressSend();

      const thanks = screen.getByRole("status");
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.instances[0]).toBe(thanks);
      expect(document.activeElement).toBe(thanks);
    } finally {
      delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });

  it("names what is missing, beside the field, and sends nothing", async () => {
    await renderForm({ siteKey: "" });
    const { send } = stubSend();

    await pressSend();

    expect(send).not.toHaveBeenCalled();
    expect(screen.getByText(/Please add the event date/)).toBeInTheDocument();
    expect(screen.getByText(/Please tell us a little/)).toBeInTheDocument();
    expect(screen.getByText(/email address or a phone number/)).toBeInTheDocument();
    expect(screen.getByLabelText("Event date *")).toHaveFocus();

    // A message clears as soon as its field is answered.
    fireEvent.change(screen.getByLabelText("Details *"), { target: { value: "A wedding band" } });
    expect(screen.queryByText(/Please tell us a little/)).not.toBeInTheDocument();
  });

  it("stops a mistyped email but does not ask for one when a phone number is given", async () => {
    await renderForm({ siteKey: "" });
    const { send } = stubSend();

    fillMinimum();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "laura@gmail" } });
    await pressSend();
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByText(/doesn't look complete/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "" } });
    await pressSend();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("starts the human check only once the visitor starts the form, and keeps it out of sight", async () => {
    const widget = stubWidget();
    await renderForm();
    expect(widget.renderWidget).not.toHaveBeenCalled();

    fireEvent.focus(screen.getByLabelText("Details *"));
    expect(widget.renderWidget).toHaveBeenCalledTimes(1);
    expect(widget.options().appearance).toBe("interaction-only");
  });

  it("sends the token when the check has passed", async () => {
    const widget = stubWidget();
    await renderForm();
    const { sent } = stubSend();

    fillMinimum();
    act(() => { widget.options().callback("token-1"); });
    await pressSend();

    expect(sent()).toMatchObject({ turnstileToken: "token-1", captcha_status: "passed" });
    expect(screen.getByRole("status")).toHaveTextContent("Enquiry received");
  });

  it("still sends when the check has failed, says so to the server, and records the reason once", async () => {
    const widget = stubWidget();
    await renderForm();
    const { send, sent } = stubSend();

    fillMinimum();
    let handled: boolean | void;
    act(() => {
      handled = widget.options()["error-callback"]?.("300030");
      widget.options()["error-callback"]?.("300030");
    });
    // Returning true tells Cloudflare the error was dealt with, so it does not
    // also throw a script error on the page.
    expect(handled).toBe(true);
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await pressSend();

    expect(send).toHaveBeenCalledTimes(1);
    expect(sent()).toMatchObject({ turnstileToken: "", captcha_status: "failed_300030" });
    expect(typeof sent().elapsed_ms).toBe("number");
    expect(screen.getByRole("status")).toHaveTextContent("Enquiry received");

    const reported = vi.mocked(window.clarity!).mock.calls.filter(
      ([kind, name]) => kind === "event" && name === "quote_form_captcha_error",
    );
    expect(reported).toHaveLength(1);
    expect(window.clarity).toHaveBeenCalledWith("set", "captcha_error", "failed_300030");
  });

  it("survives Cloudflare refusing to draw the check at all, and still sends", async () => {
    const widget = stubWidget();
    widget.renderWidget.mockImplementation(() => { throw new Error("Invalid sitekey"); });
    await renderForm();
    const { sent } = stubSend();

    fillMinimum();
    expect(screen.getByLabelText("Details *")).toBeInTheDocument();
    await pressSend();

    expect(sent()).toMatchObject({ turnstileToken: "", captcha_status: "failed_render" });
    expect(screen.getByRole("status")).toHaveTextContent("Enquiry received");
  });

  it("treats an expired check as not passed yet", async () => {
    vi.useFakeTimers();
    const widget = stubWidget();
    await renderForm();
    const { sent } = stubSend();

    fillMinimum();
    act(() => {
      widget.options().callback("token-1");
      (widget.options() as unknown as Record<string, () => void>)["expired-callback"]();
    });
    fireEvent.click(screen.getByRole("button", { name: "Request my quote" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(3500); });

    expect(sent()).toMatchObject({ turnstileToken: "", captcha_status: "pending" });
  });

  it("clears and locks the date when it is marked not confirmed", async () => {
    await renderForm({ siteKey: "" });
    fireEvent.change(screen.getByLabelText("Event date *"), { target: { value: "2027-03-12" } });
    fireEvent.click(screen.getByLabelText("Date not confirmed yet"));
    expect(screen.getByLabelText("Event date *")).toBeDisabled();
    expect(screen.getByLabelText("Event date *")).toHaveValue("");
  });

  it("still sends when Cloudflare's script never arrived", async () => {
    await renderForm(); // site key set, but no window.turnstile
    const { sent } = stubSend();

    fillMinimum();
    await pressSend();

    expect(sent()).toMatchObject({ turnstileToken: "", captcha_status: "not_loaded" });
    expect(screen.getByRole("status")).toHaveTextContent("Enquiry received");
  });

  it("waits a few seconds for a check that is still running, then sends without it", async () => {
    vi.useFakeTimers();
    stubWidget();
    await renderForm();
    const { send, sent } = stubSend();

    fillMinimum();
    fireEvent.click(screen.getByRole("button", { name: "Request my quote" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(send).not.toHaveBeenCalled();

    await act(async () => { await vi.advanceTimersByTimeAsync(2500); });
    expect(send).toHaveBeenCalledTimes(1);
    expect(sent()).toMatchObject({ turnstileToken: "", captcha_status: "pending" });
  });

  it("keeps the details and offers email and phone when the send fails, then retries with a fresh check", async () => {
    const widget = stubWidget();
    await renderForm();
    const { send, sent } = stubSend({ ok: false, status: 500, error: "Failed to send message" });

    fillMinimum();
    act(() => { widget.options().callback("token-1"); });
    await pressSend();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Sorry, your enquiry didn't send.");
    expect(alert).toHaveTextContent("Failed to send message");
    expect(alert).toHaveTextContent("info@eventsound.ie");
    expect(screen.getByRole("link", { name: /Call \+353 86 352 0476/ })).toHaveAttribute("href", "tel:+353863520476");
    expect(screen.getByRole("button", { name: /Email these details instead/ })).toBeInTheDocument();
    expect(screen.getByLabelText("Details *")).toHaveValue("Two screens for a conference");
    // What was typed must not be written into the message, where a session
    // recording could pick it up.
    expect(alert.innerHTML).not.toContain("086 000 0000");
    expect(alert.innerHTML).not.toContain("Two screens");

    // A token works only once, so a new one is asked for.
    expect(widget.reset).toHaveBeenCalledWith("widget-1");
    expect(window.clarity).toHaveBeenCalledWith("set", "status", "500");

    act(() => { widget.options().callback("token-2"); });
    await pressSend("Try again");
    expect(send).toHaveBeenCalledTimes(2);
    expect(sent(1).turnstileToken).toBe("token-2");
  });

  it("shows the fallback when the connection drops", async () => {
    await renderForm({ siteKey: "" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    fillMinimum();
    await pressSend();

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't reach our server");
    expect(window.clarity).toHaveBeenCalledWith("set", "status", "network");
  });

  it("preselects the service a page asks for and leaves the visitor's own choice alone", async () => {
    const { rerender } = await renderForm({ siteKey: "", props: { defaultServices: ["Lighting Design"], formContext: "Lighting Design" } });
    const { ContactForm } = await import("@/components/site/ContactForm");
    expect(screen.getByLabelText("What do you need?")).toHaveValue("Lighting Design");

    fireEvent.change(screen.getByLabelText("What do you need?"), { target: { value: "Sound / PA Systems" } });
    rerender(<ContactForm defaultServices={["Lighting Design"]} formContext="Lighting Design" />);
    expect(screen.getByLabelText("What do you need?")).toHaveValue("Sound / PA Systems");
  });

  it("offers a service that is not in the standard list when a page preselects it", async () => {
    await renderForm({ siteKey: "", props: { defaultServices: ["Sound Hire"], formContext: "Sound Hire" } });
    expect(screen.getByLabelText("What do you need?")).toHaveValue("Sound Hire");
    expect(screen.getByRole("option", { name: "Not sure yet" })).toBeInTheDocument();
  });

  it("builds an email holding what the visitor typed", async () => {
    const { buildEnquiryMailto } = await import("@/lib/enquiryMailto");

    const link = buildEnquiryMailto(
      {
        name: "Laura", email: "laura@example.ie", phone: "", need: "LED Video Walls",
        event_date: "", event_date_tbc: true, venue: "Mullingar",
        message: "Two stages & a screen", honeypot: "",
      },
      "LED Video Walls",
    );

    expect(link.startsWith("mailto:info@eventsound.ie?subject=Quote%20request%20from%20Laura&body=")).toBe(true);
    const body = decodeURIComponent(link.split("&body=")[1]);
    expect(body).toContain("Name: Laura");
    expect(body).toContain("Event date: Not confirmed yet");
    expect(body).toContain("What I need: LED Video Walls");
    expect(body).toContain("Event details:\nTwo stages & a screen");
    expect(body).not.toContain("Phone:");
    expect(body).not.toContain("Enquiring about");

    const long = buildEnquiryMailto(
      { name: "", email: "", phone: "1", need: "", event_date: "", event_date_tbc: true, venue: "", message: "x".repeat(5000), honeypot: "" },
      "General enquiry",
    );
    expect(long.length).toBeLessThan(2000);
    expect(decodeURIComponent(long)).toContain("please paste the rest");
  });
});
