import {
  type Dictionary,
  type Entry,
  Kanji,
  type KanjiDictionary,
  type Level,
  LookupResult,
} from "@open-dictionaries/core";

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
const CachedKanji = Kanji.array();

interface Schema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

function cacheKey(origin: string, slug: string, query: string, level: Level): Request {
  const url = new URL(`/cache/${CACHE_VERSION}/${slug}/lookup`, origin);
  url.searchParams.set("level", level);
  url.searchParams.set("query", query);
  return new Request(url);
}

function kanjiCacheKey(origin: string, slug: string, characters: readonly string[]): Request {
  const url = new URL(`/cache/${CACHE_VERSION}/${slug}/kanji`, origin);
  url.searchParams.set("characters", characters.join(""));
  return new Request(url);
}

async function cached<T>(hit: Response | undefined, schema: Schema<T>): Promise<T | undefined> {
  if (!hit) return undefined;
  const parsed = schema.safeParse(await hit.json().catch(() => undefined));
  return parsed.success ? parsed.data : undefined;
}

function store(cache: LookupCache, key: Request, value: unknown[]): Promise<void> {
  const ttl = value.length > 0 ? ENTRY_TTL_SECONDS : NO_ENTRY_TTL_SECONDS;
  return cache.put(
    key,
    Response.json(value, { headers: { "cache-control": `public, max-age=${ttl}` } }),
  );
}

export function cacheLookups(
  dictionary: Dictionary,
  { cache, origin, waitUntil }: CacheOptions,
): Dictionary {
  const source = dictionary.kanji;
  const kanji: KanjiDictionary | undefined = source && {
    name: source.name,
    async lookup(characters) {
      const key = kanjiCacheKey(origin, dictionary.slug, characters);
      const hit = await cached(await cache.match(key), CachedKanji);
      if (hit) return hit;

      const found = await source.lookup(characters);
      waitUntil(store(cache, key, found));
      return found;
    },
  };
  return {
    ...dictionary,
    ...(kanji ? { kanji } : {}),
    async lookup(rawQuery: string, level: Level): Promise<Entry[]> {
      const query = rawQuery.trim().normalize("NFC");
      const key = cacheKey(origin, dictionary.slug, query, level);
      const hit = await cached(await cache.match(key), CachedEntries);
      if (hit) return hit;

      const entries = await dictionary.lookup(query, level);
      waitUntil(store(cache, key, entries));
      return entries;
    },
  };
}
