import { type Dictionary, type Entry, type Level, LookupResult } from "@open-dictionaries/core";

export const ENTRY_TTL_SECONDS = 7 * 24 * 60 * 60;
export const NO_ENTRY_TTL_SECONDS = 24 * 60 * 60;

export type LookupCache = Pick<Cache, "match" | "put">;

export interface CacheOptions {
  cache: LookupCache;
  origin: string;
  waitUntil: (promise: Promise<unknown>) => void;
}

const CachedEntries = LookupResult.shape.entries;

function cacheKey(origin: string, slug: string, query: string, level: Level): Request {
  const normalizedQuery = encodeURIComponent(query.trim().normalize("NFC"));
  return new Request(new URL(`/cache/${slug}/lookup/${level}/${normalizedQuery}`, origin));
}

export function cacheLookups(
  dictionary: Dictionary,
  { cache, origin, waitUntil }: CacheOptions,
): Dictionary {
  return {
    ...dictionary,
    async lookup(query: string, level: Level): Promise<Entry[]> {
      const key = cacheKey(origin, dictionary.slug, query, level);
      const hit = await cache.match(key);
      if (hit) return CachedEntries.parse(await hit.json());

      const entries = await dictionary.lookup(query, level);
      const ttl = entries.length > 0 ? ENTRY_TTL_SECONDS : NO_ENTRY_TTL_SECONDS;
      const response = Response.json(entries, {
        headers: { "cache-control": `public, max-age=${ttl}` },
      });
      waitUntil(cache.put(key, response));
      return entries;
    },
  };
}
