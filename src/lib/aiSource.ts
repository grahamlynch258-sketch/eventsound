// Labels an enquiry that came from an AI assistant, so the owner can see which
// ones. Kept free of imports so the browser code and the contact function can
// both use it.

const AI_SOURCES: Array<{ label: string; hosts: string[]; tokens: string[] }> = [
  { label: "ChatGPT", hosts: ["chatgpt.com", "chat.openai.com"], tokens: ["chatgpt"] },
  { label: "Perplexity", hosts: ["perplexity.ai"], tokens: ["perplexity"] },
  { label: "Copilot", hosts: ["copilot.microsoft.com"], tokens: ["copilot"] },
  { label: "Gemini", hosts: ["gemini.google.com"], tokens: ["gemini"] },
  { label: "Claude", hosts: ["claude.ai"], tokens: ["claude"] },
];

function hostOf(value: string): string {
  const text = value.trim().toLowerCase();
  if (!text) return "";
  try {
    return new URL(text.includes("://") ? text : `https://${text}`).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function matchHost(value: string): string {
  const host = hostOf(value);
  if (!host) return "";
  const hit = AI_SOURCES.find((source) => source.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  return hit?.label ?? "";
}

/**
 * Returns "ChatGPT", "Perplexity", "Copilot", "Gemini" or "Claude" when the
 * referrer's host, or the utm_source value, belongs to that assistant;
 * otherwise an empty string. Referrers are checked first, in the order given.
 */
export function detectAiSource(referrers: string[], utmSource = ""): string {
  for (const referrer of referrers) {
    const label = matchHost(referrer);
    if (label) return label;
  }
  const utm = utmSource.trim().toLowerCase();
  if (!utm) return "";
  const byHost = matchHost(utm);
  if (byHost) return byHost;
  return AI_SOURCES.find((source) => source.tokens.includes(utm))?.label ?? "";
}
