import { readdirSync, readFileSync } from "node:fs";
import type { DictionaryCode, Fetch } from "../src";

const FIXTURES = new URL("../fixtures/", import.meta.url);

const SEARCH_WORDS: Record<string, string> = { klover: "kløver", rulle_opp: "rulle opp" };

export function fixture(path: string): unknown {
  return JSON.parse(readFileSync(new URL(path, FIXTURES), "utf8"));
}

function routesFor(dictionary: DictionaryCode): Record<string, unknown> {
  const routes: Record<string, unknown> = {
    [`/${dictionary}/concepts.json`]: fixture(`${dictionary}/concepts.json`),
  };
  for (const file of readdirSync(new URL(`${dictionary}/`, FIXTURES))) {
    const article = /^article_(\d+)_/.exec(file);
    if (article) {
      routes[`/${dictionary}/article/${article[1]}.json`] = fixture(`${dictionary}/${file}`);
    }
    const search = /^search_(.+)\.json$/.exec(file);
    if (search?.[1]) {
      const word = SEARCH_WORDS[search[1]] ?? search[1];
      routes[`/api/articles?w=${word}`] = fixture(`${dictionary}/${file}`);
    }
  }
  return routes;
}

export interface Recorded {
  fetch: Fetch;
  requests: { url: string; userAgent: string | null }[];
}

export function recordedOrd(
  dictionary: DictionaryCode,
  overrides: Record<string, Response> = {},
): Recorded {
  const routes = routesFor(dictionary);
  const requests: Recorded["requests"] = [];
  const fetch: Fetch = async (input, init) => {
    requests.push({ url: input, userAgent: new Headers(init?.headers).get("user-agent") });
    const url = new URL(input);
    const key =
      url.pathname === "/api/articles"
        ? `/api/articles?w=${url.searchParams.get("w")}`
        : url.pathname;
    const override = overrides[key];
    if (override) return override;
    if (!(key in routes)) return new Response("not found", { status: 404 });
    return Response.json(routes[key]);
  };
  return { fetch, requests };
}
