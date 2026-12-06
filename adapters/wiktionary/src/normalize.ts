import type { Attribution, Entry, MatchedForm, Sense } from "@open-dictionaries/core";
import type { Edition } from "./editions.ts";
import { partOfSpeech, TRANSLATION_LANGUAGES } from "./labels.ts";
import type { RawExample, StoredEntry } from "./schemas.ts";

export const DATA_SOURCES_URL =
  "https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md#wiktionary-editions";

export function source(
  edition: Edition,
): Omit<Attribution, "url" | "retrievedAt" | "dataset"> & { notice: string } {
  return {
    name: "Kaikki.org",
    system: "wiktextract",
    publisher: `${edition.name} contributors`,
    license: "CC BY-SA 4.0",
    notice: `License: https://creativecommons.org/licenses/by-sa/4.0/. Authors: the page history on ${edition.name}. Adapted: reformatted; form-of pages folded into their headword; pronunciation, etymology, related words, inflection tables and most translations left out; changes listed at ${DATA_SOURCES_URL}`,
  };
}

export function wiktionaryUrl(edition: Edition, word: string): string {
  return `https://${edition.code}.wiktionary.org/wiki/${encodeURIComponent(word.replaceAll(" ", "_"))}`;
}

type SenseNumber = readonly [number, number];

function parseNumber(text: string): SenseNumber | undefined {
  const match = /^(\d+)(?:\.(\d+))?[a-z]?$/.exec(text.trim());
  if (!match) return undefined;
  return [Number(match[1]), Number(match[2] ?? 0)];
}

function compare(left: SenseNumber, right: SenseNumber): number {
  return left[0] - right[0] || left[1] - right[1];
}

function rangeCovers(range: string, number: string, sense: SenseNumber): boolean {
  if (range === number) return true;
  const [from = "", to] = range.split(/[-–]/).map((part) => part.trim());
  if (to === undefined) return /^\d+$/.test(from) && Number(from) === sense[0];
  const start = parseNumber(from);
  if (!start) return false;
  const end =
    to.includes(".") || start[1] === 0 ? parseNumber(to) : parseNumber(`${start[0]}.${to}`);
  if (!end) return false;
  const last: SenseNumber = end[1] === 0 ? [end[0], Number.POSITIVE_INFINITY] : end;
  const first: SenseNumber = start[1] === 0 ? [start[0], 0] : start;
  return compare(first, sense) <= 0 && compare(sense, last) <= 0;
}

export function senseIndexCovers(senseIndex: string | undefined, number: string): boolean {
  const sense = parseNumber(number);
  if (!senseIndex || !sense) return false;
  return senseIndex
    .split(/\s*[,/]\s*|\s+oder\s+/)
    .some((range) => rangeCovers(range.trim(), number, sense));
}

const TABLE_TEMPLATE_REF = "table";
const LEADING_PUNCTUATION = /^[\s,;]+/;

function exampleText(example: RawExample): string {
  return example.ref && example.ref !== TABLE_TEMPLATE_REF
    ? `${example.text} (${example.ref})`
    : example.text;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function toSenses(entry: StoredEntry): Sense[] {
  const labels = [...partOfSpeech(entry.pos, entry.pos_title), ...entry.tags];
  return entry.senses.map((sense, position): Sense => {
    const number = sense.sense_index ?? String(position + 1);
    return {
      number,
      definitions: sense.glosses.map((gloss) => gloss.replace(LEADING_PUNCTUATION, "")),
      partOfSpeech: labels,
      register: unique([...sense.tags, ...sense.raw_tags]),
      domains: sense.topics,
      notes: [],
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
            TRANSLATION_LANGUAGES.includes(translation.lang_code) &&
            senseIndexCovers(translation.sense_index, number),
        )
        .map((translation) => ({ language: translation.lang_code, text: translation.word })),
    };
  });
}

export function toEntry(
  edition: Edition,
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
    id: `${edition.slug}:${entry.word}:${homonym}`,
    headword: entry.word,
    homonym,
    language: edition.code,
    writings: [],
    readings: [],
    senses,
    ...(matchedForm ? { matchedForm } : {}),
    source: {
      ...source(edition),
      dataset: `${edition.name} dump of ${release}`,
      url: wiktionaryUrl(edition, entry.word),
      retrievedAt: release,
    },
  };
}
