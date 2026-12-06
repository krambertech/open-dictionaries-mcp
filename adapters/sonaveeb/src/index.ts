import {
  defineTool,
  type DictionaryEndpoint,
  type DictionaryTool,
  Level,
  WordQuery,
} from "@open-dictionaries/core";
import { z } from "zod";
import { CollocationLookup, FormsLookup, RelationLookup, WordLookup } from "./answers";
import { createEkilexClient, type EkilexClient, type Fetch } from "./ekilex";
import { toCollocations, toRelations, toWord, toWordForms } from "./normalize";
import {
  renderCollocationLookup,
  renderFormsLookup,
  renderRelationLookup,
  renderWordLookup,
} from "./render";
import type { WordRef } from "./schemas";

export {
  CollocationLookup,
  FormsLookup,
  RelationLookup,
  WordLookup,
  type Word,
  type WordForms,
} from "./answers";
export { createEkilexClient, type EkilexClient, type Fetch } from "./ekilex";
export { COLLOCATION_DATASET, isShown, MORPHOLOGY_DATASET, SOURCE, sonaveebUrl } from "./normalize";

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

async function candidates(ekilex: EkilexClient, query: string): Promise<WordRef[]> {
  const byForm = estonianWords(await ekilex.searchForm(query));
  if (byForm.length > 0) return byForm;
  return estonianWords(await ekilex.searchWord(query));
}

async function inDataset(ekilex: EkilexClient, words: WordRef[]): Promise<WordRef[]> {
  const headwords = [...new Set(words.map((word) => word.wordValue))];
  const found = await Promise.all(headwords.map((headword) => ekilex.searchWord(headword)));
  const ids = new Set(
    found
      .flat()
      .filter((word) => word.wordPublic === true)
      .map((word) => word.wordId),
  );
  return words.filter((word) => ids.has(word.wordId));
}

export function createSonaveeb({
  apiKey,
  fetch,
  now = () => new Date(),
}: SonaveebOptions): DictionaryEndpoint {
  const ekilex = createEkilexClient(apiKey, fetch);
  const today = () => now().toISOString().slice(0, 10);

  async function details(query: string) {
    const words = await candidates(ekilex, query);
    return Promise.all(words.map((word) => ekilex.wordDetails(word.wordId)));
  }

  const lookupWord: DictionaryTool = defineTool({
    name: "lookup_word",
    title: "Look up an Estonian word in Sõnaveeb",
    description:
      'Use when the user asks what an Estonian word means, gives an inflected form and wants its base word, or needs examples, synonyms, translations or the case a word governs. Accepts any form of the word. Set level to "learner" for the simpler senses and examples Sõnaveeb writes for language learners.',
    input: z.object({ query: WordQuery, level: Level.default("full") }),
    output: WordLookup,
    examples: [
      { arguments: { query: "majas" }, description: 'Finds maja from the inflected form "majas".' },
      {
        arguments: { query: "minema", level: "learner" },
        description: "The learner senses of minema, with the case each one governs.",
      },
    ],
    found: (result) => result.words.length > 0,
    run: async ({ query, level }) => {
      const retrievedAt = today();
      const words = (await details(query)).flatMap(
        (detail) => toWord(detail, query, level, retrievedAt) ?? [],
      );
      return { query, level, words };
    },
    render: renderWordLookup,
  });

  const getWordForms: DictionaryTool = defineTool({
    name: "get_word_forms",
    title: "Get the forms of an Estonian word from Sõnaveeb",
    description:
      "Use when the user needs how an Estonian word inflects: its cases in singular and plural, or a verb's conjugation. Accepts any form of the word. Returns every form with its English and Estonian label, the inflection type and the stress marks EKI publishes.",
    input: z.object({ query: WordQuery }),
    output: FormsLookup,
    examples: [
      { arguments: { query: "maja" }, description: "The 14 cases of maja in singular and plural." },
      { arguments: { query: "läksin" }, description: "The conjugation of minema." },
    ],
    found: (result) => result.words.length > 0,
    run: async ({ query }) => {
      const retrievedAt = today();
      const words = await inDataset(ekilex, await candidates(ekilex, query));
      const forms = await Promise.all(
        words.map(async (word) =>
          toWordForms(word, await ekilex.paradigms(word.wordId), retrievedAt),
        ),
      );
      return { query, words: forms.flatMap((form) => form ?? []) };
    },
    render: renderFormsLookup,
  });

  const getCollocations: DictionaryTool = defineTool({
    name: "get_collocations",
    title: "Get the collocations of an Estonian word from Sõnaveeb",
    description:
      "Use when the user asks which words go together with an Estonian word, such as the adjectives that describe it or the verbs it is the object of, or wants natural example sentences. Accepts any form of the word. Returns Sõnaveeb's collocations for each sense, grouped by the neighbouring word's part of speech.",
    input: z.object({ query: WordQuery }),
    output: CollocationLookup,
    examples: [
      {
        arguments: { query: "maja" },
        description: "Uus maja, maja ehitama, majja kolima and the rest, with examples.",
      },
    ],
    found: (result) => result.words.length > 0,
    run: async ({ query }) => {
      const retrievedAt = today();
      const words = (await details(query)).flatMap(
        (detail) => toCollocations(detail, retrievedAt) ?? [],
      );
      return { query, words };
    },
    render: renderCollocationLookup,
  });

  const getRelatedWords: DictionaryTool = defineTool({
    name: "get_related_words",
    title: "Get words related to an Estonian word from Sõnaveeb",
    description:
      'Use when the user wants Estonian words built from or around a word: set expressions, compounds that start or end with it, derived words, similar words and possible equivalents in other languages. Accepts any form of the word. Set level to "learner" for the shorter lists Sõnaveeb shows learners.',
    input: z.object({ query: WordQuery, level: Level.default("full") }),
    output: RelationLookup,
    examples: [
      {
        arguments: { query: "maja" },
        description:
          "Compounds such as aiamaja and majaelanik, and set expressions such as maja pidama.",
      },
    ],
    found: (result) => result.words.length > 0,
    run: async ({ query, level }) => {
      const retrievedAt = today();
      const words = (await details(query)).flatMap(
        (detail) => toRelations(detail, level, retrievedAt) ?? [],
      );
      return { query, level, words };
    },
    render: renderRelationLookup,
  });

  return {
    slug: "sonaveeb",
    name: "Sõnaveeb",
    languageName: "Estonian",
    tools: [lookupWord, getWordForms, getCollocations, getRelatedWords],
  };
}
