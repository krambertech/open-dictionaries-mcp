import { DictionaryUnavailable } from "@open-dictionaries/core";
import type { z } from "zod";
import { FormSearch, ParadigmDetails, WordDetails, WordSearch, type WordRef } from "./schemas";

export const EKILEX_ORIGIN = "https://ekilex.ee";
export const DATASET = "eki";

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface EkilexClient {
  searchForm(form: string): Promise<WordRef[]>;
  searchWord(word: string): Promise<WordRef[]>;
  wordDetails(wordId: number): Promise<WordDetails>;
  paradigms(wordId: number): Promise<ParadigmDetails>;
}

export function createEkilexClient(apiKey: string, fetch: Fetch): EkilexClient {
  async function get<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T>> {
    const response = await fetch(`${EKILEX_ORIGIN}${path}`, {
      headers: { "ekilex-api-key": apiKey, accept: "application/json" },
    });
    if (!response.ok) throw new DictionaryUnavailable("Sõnaveeb", response.status);
    return schema.parse(await response.json());
  }

  return {
    searchForm: (form) => get(`/api/form/search/${encodeURIComponent(form)}`, FormSearch),
    searchWord: async (word) =>
      (await get(`/api/word/search/${encodeURIComponent(word)}/${DATASET}`, WordSearch)).words,
    wordDetails: (wordId) => get(`/api/word/details/${wordId}/${DATASET}`, WordDetails),
    paradigms: (wordId) => get(`/api/paradigm/details/${wordId}`, ParadigmDetails),
  };
}
