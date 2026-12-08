// JSON-LD Schema builders for structured data
import { canonicalUrlForPath } from "@/lib/seo";

export interface LocalBusinessSchema {
  name: string;
  description: string;
  url: string;
  telephone: string;
  email: string;
  address: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo?: {
    latitude: number;
    longitude: number;
  };
  openingHours?: string[];
  areaServed?: string[];
  image?: string;
  logo?: string;
}

export interface ArticleSchema {
  headline: string;
  description: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  /** Canonical URL of the page the article is the main content of. */
  mainEntityOfPage?: string;
  author: {
    name: string;
    url?: string;
    /** Explicit schema.org type. Without it, a URL implies Organization —
     *  named human authors must pass "Person" so a profile URL doesn't
     *  reclassify them as a company. */
    type?: "Person" | "Organization";
  };
  publisher: {
    name: string;
    logo?: string;
  };
  keywords?: string;
  articleSection?: string;
  articleBody?: string;
}

export interface FAQSchema {
  questions: Array<{
    question: string;
    answer: string;
  }>;
}

export function generateLocalBusinessSchema(data: LocalBusinessSchema): string {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": data.url,
    "name": data.name,
    "description": data.description,
    "url": data.url,
    "telephone": data.telephone,
    "email": data.email,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": data.address.streetAddress,
      "addressLocality": data.address.addressLocality,
      "addressRegion": data.address.addressRegion,
      "postalCode": data.address.postalCode,
      "addressCountry": data.address.addressCountry
    },
    ...(data.geo && {
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": data.geo.latitude,
        "longitude": data.geo.longitude
      }
    }),
    ...(data.openingHours && { "openingHours": data.openingHours }),
    ...(data.areaServed && { "areaServed": data.areaServed }),
    ...(data.image && { "image": data.image }),
    ...(data.logo && { "logo": data.logo })
  };

  return JSON.stringify(schema);
}

// dateModified is never earlier than datePublished.
function laterDate(published: string | undefined, modified: string | undefined): string | undefined {
  if (!modified) return undefined;
  if (!published) return modified;
  const p = Date.parse(published);
  const m = Date.parse(modified);
  return Number.isFinite(p) && Number.isFinite(m) && m < p ? published : modified;
}

export function generateArticleSchema(data: ArticleSchema): string {
  const modified = laterDate(data.datePublished, data.dateModified);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": data.headline,
    "description": data.description,
    // Empty image or date values are left out rather than written as "".
    ...(data.image && { "image": data.image }),
    ...(data.datePublished && { "datePublished": data.datePublished }),
    ...(modified && { "dateModified": modified }),
    ...(data.mainEntityOfPage && { "mainEntityOfPage": { "@type": "WebPage", "@id": data.mainEntityOfPage } }),
    "author": {
      "@type": data.author.type ?? (data.author.url ? "Organization" : "Person"),
      "name": data.author.name,
      ...(data.author.url && { "url": data.author.url })
    },
    "publisher": {
      "@type": "Organization",
      "name": data.publisher.name,
      ...(data.publisher.logo && {
        "logo": {
          "@type": "ImageObject",
          "url": data.publisher.logo
        }
      })
    },
    ...(data.keywords && { "keywords": data.keywords }),
    ...(data.articleSection && { "articleSection": data.articleSection }),
    ...(data.articleBody && { "articleBody": data.articleBody })
  };

  return JSON.stringify(schema);
}

export function generateFAQSchema(data: FAQSchema): string {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": data.questions.map(q => ({
      "@type": "Question",
      "name": q.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": q.answer
      }
    }))
  };

  return JSON.stringify(schema);
}

// --- Service Schema ---
export interface ServiceSchema {
  name: string;
  description: string;
  url: string;
  provider: {
    name: string;
    url: string;
  };
  areaServed: string[];
  serviceType: string;
}

export function generateServiceSchema(data: ServiceSchema): string {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": data.name,
    "description": data.description,
    "url": canonicalUrlForPath(data.url),
    "provider": { "@id": "https://eventsound.ie/#organization" },
    "areaServed": data.areaServed.map(area => ({
      "@type": "Place",
      "name": area
    })),
    "serviceType": data.serviceType
  };

  return JSON.stringify(schema);
}

// --- BreadcrumbList Schema ---
export interface BreadcrumbSchema {
  items: Array<{
    name: string;
    url: string;
  }>;
}

export function generateBreadcrumbSchema(data: BreadcrumbSchema): string {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": data.items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": canonicalUrlForPath(item.url)
    }))
  };

  return JSON.stringify(schema);
}

export function injectSchema(schema: string, id: string) {
  // Remove existing schema with this ID if present
  const existing = document.getElementById(id);
  if (existing) {
    existing.remove();
  }

  // Inject new schema
  const script = document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = schema;
  document.head.appendChild(script);
}

export function removeSchema(id: string) {
  const existing = document.getElementById(id);
  if (existing) {
    existing.remove();
  }
}
