import type { Attribution, Entry, MatchedForm, Sense } from "@open-dictionaries/core";
import { grammarLabels, partOfSpeech, TRANSLATION_LANGUAGES } from "./labels.ts";
import type { RawSense, StoredEntry } from "./schemas.ts";

export const SOURCE = {
  name: "Kaikki.org",
  system: "wiktextract",
  publisher: "Wikisłownik contributors",
  license: "CC BY-SA 4.0",
  notice:
    "License: https://creativecommons.org/licenses/by-sa/4.0/. Authors: the page history on Wikisłownik. Adapted: reformatted; pronunciation, etymology, related words and most translations left out; changes listed at https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md#wikisłownik-polish",
} as const satisfies Omit<Attribution, "url" | "retrievedAt" | "dataset">;

const NAVIGATION_NOTE = /^zob(?:acz|\.)\s+też/;

export function wikislownikUrl(word: string): string {
  return `https://pl.wiktionary.org/wiki/${encodeURIComponent(word.replaceAll(" ", "_"))}`;
}

type SenseNumber = readonly [number, number];

function parseNumber(text: string): SenseNumber | undefined {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text.trim());
  if (!match) return undefined;
  return [Number(match[1]), Number(match[2] ?? 0)];
}

function compare(left: SenseNumber, right: SenseNumber): number {
  return left[0] - right[0] || left[1] - right[1];
}

function rangeCovers(range: string, sense: SenseNumber): boolean {
  const [from = "", to] = range.split(/[-–]/).map((part) => part.trim());
  const start = parseNumber(from);
  if (!start) return false;
  if (to === undefined) return start[1] === 0 ? start[0] === sense[0] : compare(start, sense) === 0;
  const end =
    to.includes(".") || start[1] === 0 ? parseNumber(to) : parseNumber(`${start[0]}.${to}`);
  if (!end) return false;
  const last: SenseNumber = end[1] === 0 ? [end[0], Number.POSITIVE_INFINITY] : end;
  const first: SenseNumber = start[1] === 0 ? [start[0], 0] : start;
  return compare(first, sense) <= 0 && compare(sense, last) <= 0;
}

export function senseIndexCovers(senseIndex: string | null | undefined, number: string): boolean {
  const sense = parseNumber(number);
  if (!senseIndex || !sense) return false;
  return senseIndex.split(",").some((range) => rangeCovers(range, sense));
}

const TABLE_TEMPLATE_REF = "table";
const LEADING_PUNCTUATION = /^[\s,;]+/;

function exampleText(example: RawSense["examples"][number]): string {
  return example.ref && example.ref !== TABLE_TEMPLATE_REF
    ? `${example.text} (${example.ref})`
    : example.text;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function toSenses(entry: StoredEntry): Sense[] {
  const shownNotes = new Set<string>();
  const labels = [...partOfSpeech(entry.pos, entry.pos_title), ...grammarLabels(entry.tags)];
  return entry.senses
    .filter((sense) => sense.glosses.length > 0)
    .map((sense, position): Sense => {
      const number = sense.sense_index ?? String(position + 1);
      const notes = sense.notes.filter(
        (note) => !NAVIGATION_NOTE.test(note) && !shownNotes.has(note) && shownNotes.add(note),
      );
      return {
        number,
        definitions: sense.glosses.map((gloss) => gloss.replace(LEADING_PUNCTUATION, "")),
        partOfSpeech: labels,
        register: unique([...sense.tags, ...sense.raw_tags]),
        domains: sense.topics,
        notes,
        examples: sense.examples.map((example) => ({
          text: exampleText(example),
          translations: [],
        })),
        synonyms: unique(
          entry.synonyms
            .filter((synonym) => senseIndexCovers(synonym.sense_index, number))
            .map((synonym) => synonym.word),
        ),
        translations: entry.translations
          .filter(
            (translation) =>
              TRANSLATION_LANGUAGES.has(translation.lang_code) &&
              senseIndexCovers(translation.sense_index, number),
          )
          .map((translation) => ({ language: translation.lang_code, text: translation.word })),
      };
    });
}

export function toEntry(
  entry: StoredEntry,
  {
    homonym,
    matchedForm,
    release,
  }: { homonym: number; matchedForm?: MatchedForm; release: string },
): Entry | undefined {
  const senses = toSenses(entry);
  if (senses.length === 0) return undefined;
  return {
    id: `wikislownik:${entry.word}:${homonym}`,
    headword: entry.word,
    homonym,
    language: "pl",
    writings: [],
    readings: [],
    senses,
    ...(matchedForm ? { matchedForm } : {}),
    source: {
      ...SOURCE,
      dataset: `Wikisłownik dump of ${release}`,
      url: wikislownikUrl(entry.word),
      retrievedAt: release,
    },
  };
}
