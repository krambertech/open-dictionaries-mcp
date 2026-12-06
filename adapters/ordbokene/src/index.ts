import type { Dictionary, Entry } from "@open-dictionaries/core";
import { type DictionaryCode, DICTIONARIES, isHeadwordMatch, toEntry } from "./normalize";
import { createOrdClient, type Fetch } from "./ord-api";
import type { Article } from "./schemas";

export { createOrdClient, type Fetch, ORD_ORIGIN, type OrdClient, USER_AGENT } from "./ord-api";
export { type DictionaryCode, DICTIONARIES, ordbokeneUrl, SOURCE, toEntry } from "./normalize";

export const MAX_ENTRIES = 8;

export interface OrdbokeneOptions {
  dictionary: DictionaryCode;
  fetch: Fetch;
  now?: () => Date;
}

function homonym(article: Article): number {
  return article.lemmas[0]?.hgno ?? 0;
}

function headwordsFirst(articles: Article[], dictionary: DictionaryCode, query: string) {
  const exact = articles
    .filter((article) => isHeadwordMatch(article, dictionary, query))
    .toSorted((a, b) => homonym(a) - homonym(b));
  const inflected = articles.filter((article) => !isHeadwordMatch(article, dictionary, query));
  return [...exact, ...inflected];
}

export function createOrdbokene({
  dictionary,
  fetch,
  now = () => new Date(),
}: OrdbokeneOptions): Dictionary {
  const { slug, name, languageName } = DICTIONARIES[dictionary];
  const ord = createOrdClient(dictionary, name, fetch);

  return {
    slug,
    name,
    languageName,
    async lookup(query: string): Promise<Entry[]> {
      const retrievedAt = now().toISOString().slice(0, 10);
      const articleIds = (await ord.searchArticles(query)).slice(0, MAX_ENTRIES);
      if (articleIds.length === 0) return [];
      const [expansions, articles] = await Promise.all([
        ord.expansions(),
        Promise.all(articleIds.map((articleId) => ord.article(articleId))),
      ]);
      return headwordsFirst(articles, dictionary, query).flatMap(
        (article) => toEntry(article, dictionary, query, expansions, retrievedAt) ?? [],
      );
    },
  };
}
