import { type Dictionary, type Entry, type Level, LookupResult } from "@open-dictionaries/core";

export const ENTRY_TTL_SECONDS = 7 * 24 * 60 * 60;
export const NO_ENTRY_TTL_SECONDS = 24 * 60 * 60;
export const CACHE_VERSION = "v1";

export type LookupCache = Pick<Cache, "match" | "put">;

export interface CacheOptions {
  cache: LookupCache;
  origin: string;
  waitUntil: (promise: Promise<unknown>) => void;
}

const CachedEntries = LookupResult.shape.entries;

function cacheKey(origin: string, slug: string, query: string, level: Level): Request {
  const url = new URL(`/cache/${CACHE_VERSION}/${slug}/lookup`, origin);
  url.searchParams.set("level", level);
  url.searchParams.set("query", query);
  return new Request(url);
}

async function cachedEntries(hit: Response | undefined): Promise<Entry[] | undefined> {
  if (!hit) return undefined;
  const parsed = CachedEntries.safeParse(await hit.json().catch(() => undefined));
  return parsed.success ? parsed.data : undefined;
}

export function cacheLookups(
  dictionary: Dictionary,
  { cache, origin, waitUntil }: CacheOptions,
): Dictionary {
  return {
    ...dictionary,
    async lookup(rawQuery: string, level: Level): Promise<Entry[]> {
      const query = rawQuery.trim().normalize("NFC");
      const key = cacheKey(origin, dictionary.slug, query, level);
      const hit = await cachedEntries(await cache.match(key));
      if (hit) return hit;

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
