import type { DictionaryEndpoint, ServerListing } from "@open-dictionaries/core";
import { ICONS } from "./icons.generated";

export interface ListingPage {
  origin: string;
  slug: string;
}

export function serverListing(
  endpoint: DictionaryEndpoint,
  { origin, slug }: ListingPage,
): ServerListing {
  const png = `/icons/${slug}-512.png`;
  const svg = `/icons/${slug}.svg`;
  return {
    title: `${endpoint.name} (${endpoint.languageName} dictionary)`,
    description: `Look up ${endpoint.languageName} words in ${endpoint.name}.`,
    websiteUrl: `${origin}/${slug}`,
    icons: [
      ...(png in ICONS
        ? [{ src: `${origin}${png}`, mimeType: "image/png", sizes: ["512x512"] }]
        : []),
      ...(svg in ICONS
        ? [{ src: `${origin}${svg}`, mimeType: "image/svg+xml", sizes: ["any"] }]
        : []),
    ],
  };
}

export function iconResponse(request: Request, pathname: string): Response | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return undefined;
  const icon = ICONS[pathname];
  if (!icon) return undefined;
  const body =
    request.method === "HEAD" ? null : Uint8Array.from(atob(icon.base64), (c) => c.charCodeAt(0));
  return new Response(body, {
    headers: {
      "content-type": icon.type,
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
      "access-control-allow-origin": "*",
    },
  });
}
