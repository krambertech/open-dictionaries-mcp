import type { Dictionary, Entry } from "@open-dictionaries/core";
import { type DictionaryCode, DICTIONARIES, matchingLemma, toEntry } from "./normalize";
import { createOrdClient, type Fetch } from "./ord-api";
import type { Article } from "./schemas";

export { createOrdClient, type Fetch, ORD_ORIGIN, type OrdClient, USER_AGENT } from "./ord-api";
export { type DictionaryCode, DICTIONARIES, ordbokeneUrl, SOURCE, toEntry } from "./normalize";

export const MAX_ARTICLES = 20;

export interface OrdbokeneOptions {
  dictionary: DictionaryCode;
  fetch: Fetch;
  now?: () => Date;
}

function headwordsFirst(articles: Article[], dictionary: DictionaryCode, query: string) {
  const homographs = articles
    .map((article) => ({ article, lemma: matchingLemma(article, dictionary, query) }))
    .filter(({ lemma }) => lemma !== undefined)
    .toSorted((a, b) => homographOrder(a.lemma?.hgno) - homographOrder(b.lemma?.hgno))
    .map(({ article }) => article);
  const inflected = articles.filter((article) => !homographs.includes(article));
  return [...homographs, ...inflected];
}

function homographOrder(hgno: number | null | undefined): number {
  return hgno ? hgno : Number.POSITIVE_INFINITY;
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
    matchesInflectedForms: true,
    async lookup(query: string): Promise<Entry[]> {
      const retrievedAt = now().toISOString().slice(0, 10);
      const articleIds = (await ord.searchArticles(query)).slice(0, MAX_ARTICLES);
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
