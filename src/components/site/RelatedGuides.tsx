import { Link } from "react-router-dom";
import relatedGuides from "@/content/relatedGuides.json";

/**
 * A short list of live guides at the end of a service page. The list for each
 * page lives in src/content/relatedGuides.json (the same file the build reads
 * for the static page), so there is one place to maintain it.
 */
export function RelatedGuides({ route }: { route: string }) {
  const slugs: string[] = (relatedGuides.byRoute as Record<string, string[]>)[route] ?? [];
  if (slugs.length === 0) return null;
  const titles = relatedGuides.guides as Record<string, string>;
  return (
    <section aria-labelledby="related-guides-heading" className="mx-auto my-12 max-w-3xl px-4 text-left">
      <h2 id="related-guides-heading" className="text-2xl font-semibold">Guides</h2>
      <ul className="mt-4 space-y-2 text-muted-foreground">
        {slugs.map((slug) => (
          <li key={slug}>
            <Link to={`/blog/${slug}/`} className="text-accent hover:underline">
              {titles[slug]}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
