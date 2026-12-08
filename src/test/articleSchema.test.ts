import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { generateArticleSchema } from "@/lib/schema";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

const base = {
  headline: "A guide",
  description: "About a guide",
  image: "https://eventsound.ie/img.jpg",
  datePublished: "2026-12-01T09:00:00.000Z",
  dateModified: "2026-12-03T09:00:00.000Z",
  mainEntityOfPage: "https://eventsound.ie/blog/a-guide/",
  author: { name: "EventSound", url: "https://eventsound.ie", type: "Organization" as const },
  publisher: { name: "EventSound AV Services", logo: "https://eventsound.ie/Brand/logo_transparent.png" },
};

describe("Article schema", () => {
  it("never dates a change before the publish date", () => {
    const schema = JSON.parse(generateArticleSchema({ ...base, dateModified: "2026-11-01T09:00:00.000Z" }));
    expect(schema.dateModified).toBe(base.datePublished);
    expect(JSON.parse(generateArticleSchema(base)).dateModified).toBe(base.dateModified);
  });

  it("names the page it is the main content of", () => {
    const schema = JSON.parse(generateArticleSchema(base));
    expect(schema.mainEntityOfPage).toEqual({ "@type": "WebPage", "@id": "https://eventsound.ie/blog/a-guide/" });
  });

  it("leaves out an empty image or publish date", () => {
    const schema = JSON.parse(generateArticleSchema({ ...base, image: "", datePublished: "" }));
    expect("image" in schema).toBe(false);
    expect("datePublished" in schema).toBe(false);
  });

  it("uses one publisher name in the browser and in the static build", () => {
    expect(read("src/pages/BlogPost.tsx")).toContain('publisher: { name: "EventSound AV Services"');
    expect(read("scripts/prerender.mjs")).toContain("publisher: { name: 'EventSound AV Services'");
    expect(read("scripts/prerender.mjs")).toContain("mainEntityOfPage");
    expect(read("scripts/prerender.mjs")).toContain("function laterDate(");
  });
});

describe("one <main> per page", () => {
  it.each(["src/pages/Blog.tsx", "src/pages/BlogPost.tsx"])("%s leaves <main> to PageShell", (file) => {
    expect(read(file)).not.toMatch(/<main[\s>]/);
  });
});
