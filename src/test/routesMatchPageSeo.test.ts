import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoFile = (filename: string) => fs.readFileSync(path.join(process.cwd(), filename), "utf8");

// The static head written by scripts/prerender.mjs is what crawlers read first;
// the page's own useSeo() call is what Google sees after JavaScript runs. They
// must say the same thing, or the indexed title and description flip between
// the two.

// Routes whose title or description is built at run time from a variable, so it
// cannot be read from source text. Keep this list empty unless a page truly
// needs it, and say why next to each entry.
const SKIPPED_DYNAMIC_SEO: Record<string, string> = {};

function readRoutes(): Array<{ path: string; title: string; description: string }> {
  const script = repoFile("scripts/prerender.mjs");
  const start = script.indexOf("const ROUTES = [");
  const end = script.indexOf("\n];", start);
  expect(start).toBeGreaterThan(-1);
  return new Function(`return ${script.slice(start + "const ROUTES = ".length, end + 3)}`)();
}

function pageFiles(): Map<string, string> {
  const app = repoFile("src/App.tsx");
  const lazyImports = new Map<string, string>();
  for (const m of app.matchAll(/const (\w+) = lazy\(\(\) => import\("([^"]+)"\)\)/g)) {
    const spec = m[2].startsWith("@/") ? `src/${m[2].slice(2)}` : `src/${m[2].replace(/^\.\//, "")}`;
    lazyImports.set(m[1], `${spec}.tsx`);
  }
  const routes = new Map<string, string>();
  for (const m of app.matchAll(/<Route path="([^"]+)" element=\{<Suspense fallback=\{null\}><(\w+) \/><\/Suspense>\} \/>/g)) {
    const file = lazyImports.get(m[2]);
    if (file) routes.set(m[1], file);
  }
  return routes;
}

// First double-quoted string value for `key:` inside the page's useSeo({ ... }) call.
function seoValue(source: string, key: "title" | "description"): string | undefined {
  const call = source.indexOf("useSeo({");
  if (call === -1) return undefined;
  const rest = source.slice(call);
  const m = rest.match(new RegExp(`\\n\\s*${key}:\\s*("(?:[^"\\\\]|\\\\.)*")\\s*,`));
  return m ? (JSON.parse(m[1]) as string) : undefined;
}

describe("prerender ROUTES equal each page's own useSeo values", () => {
  const routes = readRoutes();
  const files = pageFiles();

  it("finds the routes and the page files", () => {
    expect(routes.length).toBeGreaterThan(30);
    expect(files.size).toBeGreaterThan(30);
  });

  it("only skips routes that really are dynamic", () => {
    for (const routePath of Object.keys(SKIPPED_DYNAMIC_SEO)) {
      expect(routes.some((r) => r.path === routePath)).toBe(true);
    }
  });

  it.each(readRoutes().filter((r) => !(r.path in SKIPPED_DYNAMIC_SEO)).map((r) => [r.path, r] as const))(
    "%s",
    (routePath, route) => {
      const file = files.get(routePath);
      expect(file, `no page component found for ${routePath} in src/App.tsx`).toBeTruthy();
      const source = repoFile(file as string);
      const title = seoValue(source, "title");
      const description = seoValue(source, "description");
      expect(title, `${file}: title is not a plain string, add it to SKIPPED_DYNAMIC_SEO`).toBeDefined();
      expect(description, `${file}: description is not a plain string, add it to SKIPPED_DYNAMIC_SEO`).toBeDefined();
      expect(route.title).toBe(title);
      expect(route.description).toBe(description);
    },
  );
});
