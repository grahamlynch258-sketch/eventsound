import { beforeEach, describe, expect, it, vi } from "vitest";
import { captureLeadAttribution } from "@/lib/leadAttribution";
import { detectAiSource } from "@/lib/aiSource";

describe("lead attribution", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.replaceState({}, "", "/?utm_source=google&utm_medium=cpc&utm_campaign=conference&gclid=test-click");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-07T10:00:00.000Z"));
  });

  it("retains first-touch campaign data when a visitor moves to the contact page", () => {
    const first = captureLeadAttribution();

    expect(first.utm_source).toBe("google");
    expect(first.utm_campaign).toBe("conference");
    expect(first.gclid).toBe("test-click");
    expect(first.first_landing_page).toContain("utm_source=google");

    window.history.pushState({}, "", "/contact/");
    const contact = captureLeadAttribution();

    expect(contact.landing_page).toMatch(/\/contact\/$/);
    expect(contact.utm_source).toBe("google");
    expect(contact.utm_medium).toBe("cpc");
    expect(contact.first_touch_at).toBe("2026-08-07T10:00:00.000Z");
  });

  it("leaves the AI source empty for an ordinary visit", () => {
    expect(captureLeadAttribution().ai_source).toBe("");
  });

  it("labels a visit from an AI assistant by its UTM source", () => {
    window.history.replaceState({}, "", "/?utm_source=chatgpt.com");
    expect(captureLeadAttribution().ai_source).toBe("ChatGPT");
  });
});

describe("AI source detection", () => {
  it.each([
    ["https://chatgpt.com/", "", "ChatGPT"],
    ["https://chat.openai.com/c/abc", "", "ChatGPT"],
    ["https://www.perplexity.ai/search?q=led", "", "Perplexity"],
    ["https://copilot.microsoft.com/", "", "Copilot"],
    ["https://gemini.google.com/app", "", "Gemini"],
    ["https://claude.ai/chat/1", "", "Claude"],
    ["", "chatgpt.com", "ChatGPT"],
    ["", "perplexity", "Perplexity"],
  ])("referrer %s with utm_source %s gives %s", (referrer, utm, expected) => {
    expect(detectAiSource([referrer], utm)).toBe(expected);
  });

  it("does not label ordinary search, social or look-alike hosts", () => {
    expect(detectAiSource(["https://www.google.com/"], "google")).toBe("");
    expect(detectAiSource(["https://notchatgpt.com/"], "")).toBe("");
    expect(detectAiSource(["https://example.com/?next=chatgpt.com"], "")).toBe("");
    expect(detectAiSource([""], "")).toBe("");
  });
});
