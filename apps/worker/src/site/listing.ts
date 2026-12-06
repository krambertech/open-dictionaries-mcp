import type { ServerListing } from "@open-dictionaries/core";
import { pagePath, type SiteDictionary } from "./catalog";

export function serverListing(dictionary: SiteDictionary, origin: string): ServerListing {
  return {
    title: `${dictionary.name} (${dictionary.language.english} dictionary)`,
    websiteUrl: `${origin}${pagePath(dictionary)}`,
    icons: [
      {
        src: `${origin}/icons/${dictionary.slug}-512.png`,
        mimeType: "image/png",
        sizes: ["512x512"],
      },
      { src: `${origin}${dictionary.icon}`, mimeType: "image/svg+xml", sizes: ["any"] },
    ],
  };
}
