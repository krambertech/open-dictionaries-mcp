import { DictionaryUnavailable } from "@open-dictionaries/core";
import type { z } from "zod";
import type { DictionaryCode } from "./normalize";
import { Article, ArticleSearch, Concepts } from "./schemas";
import type { Expansions } from "./text";

export const ORD_ORIGIN = "https://ord.uib.no";
export const USER_AGENT =
  "open-dictionaries-mcp (https://github.com/krambertech/open-dictionaries-mcp)";

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface OrdClient {
  searchArticles(word: string): Promise<number[]>;
  article(articleId: number): Promise<Article>;
  expansions(): Promise<Expansions>;
}

export function createOrdClient(
  dictionary: DictionaryCode,
  dictionaryName: string,
  fetch: Fetch,
): OrdClient {
  async function get<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T>> {
    const response = await fetch(`${ORD_ORIGIN}${path}`, {
      headers: { accept: "application/json", "user-agent": USER_AGENT },
    });
    if (!response.ok) throw new DictionaryUnavailable(dictionaryName, response.status);
    return schema.parse(await response.json());
  }

  return {
    async searchArticles(word) {
      const query = new URLSearchParams({ w: word, dict: dictionary, scope: "ei" });
      const result = await get(`/api/articles?${query}`, ArticleSearch);
      return result.articles[dictionary] ?? [];
    },
    article: (articleId) => get(`/${dictionary}/article/${articleId}.json`, Article),
    async expansions() {
      const { concepts } = await get(`/${dictionary}/concepts.json`, Concepts);
      return new Map(
        Object.entries(concepts).flatMap(([id, concept]) =>
          concept.expansion ? [[id, concept.expansion] as const] : [],
        ),
      );
    },
  };
}
