import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function source(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("published blog internal links", () => {
  it("links the LED service page to the live display-comparison guide", () => {
    expect(source("src/pages/v2/LEDVideoWallsV2.tsx")).toContain(
      "/blog/led-screen-or-led-wall/",
    );
  });

  it("links AV and conference pages to the live technical-brief guide", () => {
    expect(source("src/pages/services/AVProduction.tsx")).toContain(
      "/blog/conference-av-technical-brief/",
    );
    expect(source("src/pages/services/ConferenceAvHire.tsx")).toContain(
      "/blog/conference-av-technical-brief/",
    );
  });

  it("ships the same live links in the first-pass static HTML", () => {
    const prerender = source("scripts/prerender.mjs");
    // The static shell reads the same JSON file the React pages use, so the
    // two cannot drift apart.
    expect(prerender).toContain("src/content/relatedGuides.json");
    expect(prerender).toContain("shellBodyHtml = buildServicePageGuides(route.path);");
  });
});

// Guides that are live on the site. A guide is only live once it is published
// in the CMS and the site has rebuilt, so add a slug here when it goes live and
// never link a service page to a draft or a future-dated post.
const LIVE_GUIDES = [
  "video-wall-hire-guide",
  "led-wall-hire-cost-ireland",
  "led-screen-or-led-wall",
  "conference-av-costs-explained",
  "conference-av-technical-brief",
  "compare-av-quotes-guide",
  "av-hire-or-event-production",
  "awards-night-av-production-guide",
  "school-musical-sound-hire",
  "agm-town-hall-live-streaming",
  "choose-event-production-company",
  "venue-in-house-av-or-own-supplier",
];

describe("related guides on service pages", () => {
  const related = JSON.parse(source("src/content/relatedGuides.json")) as {
    guides: Record<string, string>;
    byRoute: Record<string, string[]>;
  };

  it("only names guides that are live", () => {
    const named = new Set([...Object.keys(related.guides), ...Object.values(related.byRoute).flat()]);
    for (const slug of named) {
      expect(LIVE_GUIDES, `${slug} is not in the live guide list`).toContain(slug);
    }
  });

  it("has a title for every guide used on a page", () => {
    for (const [route, slugs] of Object.entries(related.byRoute)) {
      for (const slug of slugs) {
        expect(related.guides[slug], `${route} uses ${slug} without a title`).toBeTruthy();
      }
    }
  });

  it("is rendered by every page it names", () => {
    const pages: Record<string, string> = {
      "/services/led-video-walls": "src/pages/v2/LEDVideoWallsV2.tsx",
      "/services/led-screen-hire": "src/pages/v2/LEDScreenHireV2.tsx",
      "/services/conference-av-hire": "src/pages/services/ConferenceAvHire.tsx",
      "/services/av-production": "src/pages/services/AVProduction.tsx",
      "/services/event-production": "src/pages/services/EventProduction.tsx",
      "/services/sound-hire": "src/pages/services/AudioSystems.tsx",
      "/services/virtual-events": "src/pages/services/VirtualEvents.tsx",
      "/services/video-production": "src/pages/services/VideoProduction.tsx",
      "/services/lighting-design": "src/pages/services/LightingDesign.tsx",
    };
    for (const route of Object.keys(related.byRoute)) {
      expect(pages[route], `no page file listed for ${route}`).toBeTruthy();
      expect(source(pages[route])).toContain(`<RelatedGuides route="${route}" />`);
    }
  });

  it("links the conference page to all six city pages and the LED page to its six", () => {
    const conference = source("src/pages/services/ConferenceAvHire.tsx");
    const led = source("src/pages/v2/LEDVideoWallsV2.tsx");
    for (const city of ["dublin", "cork", "galway", "belfast", "limerick", "athlone"]) {
      expect(conference).toContain(`/services/conference-av/${city}/`);
      expect(led).toContain(`/services/led-walls/${city}/`);
    }
  });

  it("lists every live guide in llms.txt", () => {
    const llms = source("public/llms.txt");
    for (const slug of LIVE_GUIDES) {
      expect(llms, `${slug} is missing from the Guides list in llms.txt`).toContain(`https://eventsound.ie/blog/${slug}/`);
    }
  });
});
