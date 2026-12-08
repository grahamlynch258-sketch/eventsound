import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const script = fs.readFileSync(path.join(process.cwd(), "scripts/prerender.mjs"), "utf8");
const template = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf8");

// prerender.mjs runs the whole build when imported, so pull the two small
// helpers out of the source text and run them here.
function extractFunction(name: string): string {
  const start = script.indexOf(`function ${name}(`);
  expect(start, `${name} missing from prerender.mjs`).toBeGreaterThan(-1);
  const end = script.indexOf("\n}\n", start);
  return script.slice(start, end + 3);
}

const { escapeHtml, setMetaContent } = new Function(
  `${extractFunction("escapeHtml")}\n${extractFunction("setMetaContent")}\nreturn { escapeHtml, setMetaContent };`,
)() as {
  escapeHtml: (s: string) => string;
  setMetaContent: (html: string, attr: string, key: string, value: string) => string;
};

function readRoutes(): Array<{ path: string; title: string; description: string }> {
  const start = script.indexOf("const ROUTES = [");
  const end = script.indexOf("\n];", start);
  return new Function(`return ${script.slice(start + "const ROUTES = ".length, end + 3)}`)();
}

describe("prerender head escaping", () => {
  it("escapes ampersands, quotes and angle brackets", () => {
    expect(escapeHtml(`Screens from 43" to 98" & <more>`)).toBe("Screens from 43&quot; to 98&quot; &amp; &lt;more&gt;");
  });

  it("never writes a route title or description into the page without escaping", () => {
    expect(script).not.toMatch(/\$\{route\.(title|description)\}/);
  });

  it("keeps every ROUTES title and description inside its attribute", () => {
    for (const route of readRoutes()) {
      let html = setMetaContent(template, "name", "description", escapeHtml(route.description));
      html = setMetaContent(html, "property", "og:title", escapeHtml(route.title));
      html = setMetaContent(html, "name", "twitter:description", escapeHtml(route.description));
      const written = [...html.matchAll(/<meta\s[^>]*?(?:name="description"|property="og:title"|name="twitter:description")[^>]*?\scontent="([^"]*)"/g)];
      expect(written.length, route.path).toBe(3);
      const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
      const byTag = (tag: string) => decode(written.find((m) => m[0].includes(tag))![1]);
      expect(byTag('name="description"'), route.path).toBe(route.description);
      expect(byTag('property="og:title"'), route.path).toBe(route.title);
      expect(byTag('name="twitter:description"'), route.path).toBe(route.description);
    }
  });

  it("does not cut the LED screen hire description at the inch mark", () => {
    const route = readRoutes().find((r) => r.path === "/services/led-screen-hire");
    expect(route?.description).toContain('43" to 98"');
    const html = setMetaContent(template, "name", "description", escapeHtml(route!.description));
    expect(html).toContain("43&quot; to 98&quot;");
  });

  it("gives each page its own twitter and og tags", () => {
    expect(script).toContain("'twitter:title'");
    expect(script).toContain("'twitter:description'");
    expect(script).toContain("'og:type'");
    const html = setMetaContent(template, "name", "twitter:title", "Page title");
    expect(html).toMatch(/name="twitter:title"\s+content="Page title"/);
  });
});
