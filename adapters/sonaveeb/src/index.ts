import type { Dictionary, Entry, Level } from "@open-dictionaries/core";
import { createEkilexClient, type Fetch } from "./ekilex";
import { toEntry } from "./normalize";
import type { WordRef } from "./schemas";

export { createEkilexClient, type EkilexClient, type Fetch } from "./ekilex";
export { isShown, SOURCE, sonaveebUrl, toEntry } from "./normalize";

export const MAX_ENTRIES = 5;

export interface SonaveebOptions {
  apiKey: string;
  fetch: Fetch;
  now?: () => Date;
}

function estonianWords(words: WordRef[]): WordRef[] {
  const seen = new Set<number>();
  return words
    .filter((word) => word.lang === "est" && !seen.has(word.wordId) && seen.add(word.wordId))
    .slice(0, MAX_ENTRIES);
}

export function createSonaveeb({
  apiKey,
  fetch,
  now = () => new Date(),
}: SonaveebOptions): Dictionary {
  const ekilex = createEkilexClient(apiKey, fetch);

  async function candidates(query: string): Promise<WordRef[]> {
    const byForm = estonianWords(await ekilex.searchForm(query));
    if (byForm.length > 0) return byForm;
    return estonianWords(await ekilex.searchWord(query));
  }

  return {
    slug: "sonaveeb",
    name: "Sõnaveeb",
    languageName: "Estonian",
    matchesInflectedForms: true,
    async lookup(query: string, level: Level): Promise<Entry[]> {
      const retrievedAt = now().toISOString().slice(0, 10);
      const words = await candidates(query);
      const details = await Promise.all(words.map((word) => ekilex.wordDetails(word.wordId)));
      return details.flatMap((detail) => toEntry(detail, query, level, retrievedAt) ?? []);
    },
  };
}
