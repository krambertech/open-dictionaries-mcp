import { type DictionaryEndpoint, type DictionaryTool, mapTools } from "@open-dictionaries/core";

export const ENTRY_TTL_SECONDS = 7 * 24 * 60 * 60;
export const NO_ENTRY_TTL_SECONDS = 24 * 60 * 60;
export const CACHE_VERSION = "v2";

export type LookupCache = Pick<Cache, "match" | "put">;

export interface CacheOptions {
  cache: LookupCache;
  origin: string;
  waitUntil: (promise: Promise<unknown>) => void;
}

function cacheKey(origin: string, slug: string, tool: string, input: object): Request {
  const url = new URL(`/cache/${CACHE_VERSION}/${slug}/${tool}`, origin);
  for (const [name, value] of Object.entries(input)) {
    url.searchParams.set(name, typeof value === "string" ? value : JSON.stringify(value));
  }
  return new Request(url);
}

function cachedTool(slug: string, tool: DictionaryTool, options: CacheOptions): DictionaryTool {
  const { cache, origin, waitUntil } = options;
  return {
    ...tool,
    async call(rawInput) {
      const input = tool.input.parse(rawInput);
      const key = cacheKey(origin, slug, tool.name, input);
      const hit = await cache.match(key);
      const restored = hit && tool.restore(await hit.json().catch(() => undefined));
      if (restored) return restored;

      const answer = await tool.call(input);
      const ttl = answer.found ? ENTRY_TTL_SECONDS : NO_ENTRY_TTL_SECONDS;
      waitUntil(
        cache.put(
          key,
          Response.json(answer.structuredContent, {
            headers: { "cache-control": `public, max-age=${ttl}` },
          }),
        ),
      );
      return answer;
    },
  };
}

export function cacheTools(
  endpoint: DictionaryEndpoint,
  options: CacheOptions,
): DictionaryEndpoint {
  return mapTools(endpoint, (tool) => cachedTool(endpoint.slug, tool, options));
}
