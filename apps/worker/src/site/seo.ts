import {
  DICTIONARIES,
  endpointPath,
  isLive,
  MAKER,
  pagePath,
  REPOSITORY_URL,
  SITE_NAME,
  SITE_ORIGIN,
  type SiteDictionary,
} from "./catalog";
import { canonicalUrl } from "./layout";

export const SITE_DESCRIPTION =
  "Open dictionaries as hosted MCP servers. Add a real dictionary to Claude, ChatGPT, VS Code or Grok Build with one remote MCP URL. Free, open source, no account and no API key.";

export const INDEXED_PATHS = [
  "/",
  ...DICTIONARIES.filter(isLive).map(pagePath),
  "/docs",
  "/docs/setup",
  "/docs/tools",
  "/docs/data",
  "/docs/privacy",
];

export function robotsTxt(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /*/mcp",
    "",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export function sitemapXml(): string {
  const urls = INDEXED_PATHS.map((path) => `  <url><loc>${canonicalUrl(path)}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

export function webManifest(): string {
  return JSON.stringify({
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "browser",
    background_color: "#f9fafb",
    theme_color: "#f9fafb",
    icons: [
      { src: "/icons/open-dictionaries-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/open-dictionaries-512.png", sizes: "512x512", type: "image/png" },
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  });
}

const PUBLISHER = {
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_ORIGIN,
  logo: canonicalUrl("/icons/open-dictionaries-512.png"),
  sameAs: [REPOSITORY_URL],
  parentOrganization: { "@type": "Organization", name: MAKER.name, url: MAKER.url },
};

export function websiteData(): unknown {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: canonicalUrl("/"),
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: PUBLISHER,
  };
}

export function datasetData(dictionary: SiteDictionary): unknown {
  return {
    "@type": "Dataset",
    name: dictionary.dataset,
    url: dictionary.sourceUrl,
    inLanguage: dictionary.language.code,
    license: dictionary.license.url,
    creator: {
      "@type": "Organization",
      name: dictionary.publisher.name,
      url: dictionary.publisher.url,
    },
  };
}

export function serverApplicationData(dictionary: SiteDictionary, description: string): unknown {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `${dictionary.name} MCP`,
    alternateName: `${dictionary.language.english} dictionary MCP server`,
    url: canonicalUrl(pagePath(dictionary)),
    description,
    applicationCategory: "ReferenceApplication",
    operatingSystem: "Any MCP client",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    image: canonicalUrl(`/icons/${dictionary.slug}-512.png`),
    installUrl: canonicalUrl(endpointPath(dictionary)),
    softwareHelp: canonicalUrl("/docs/setup"),
    license: "https://opensource.org/license/mit",
    publisher: PUBLISHER,
    isBasedOn: datasetData(dictionary),
  };
}

export function breadcrumbData(trail: { name: string; path: string }[]): unknown {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: canonicalUrl(crumb.path),
    })),
  };
}

export function faqData(questions: { question: string; answer: string }[]): unknown {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function articleData(path: string, headline: string, description: string): unknown {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline,
    description,
    url: canonicalUrl(path),
    inLanguage: "en",
    publisher: PUBLISHER,
  };
}
