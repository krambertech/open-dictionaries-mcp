import type { Attribution, Entry, MatchedForm, Sense, Writing } from "@open-dictionaries/core";
import { partOfSpeech } from "./labels.ts";
import type { Idiom, Inflection, StoredEntry, StoredSense, Variant } from "./schemas.ts";

export const SOURCE = {
  name: "Lexin",
  publisher: "Institutet för språk och folkminnen (Isof)",
  license: "CC BY 4.0",
  notice:
    "License: https://creativecommons.org/licenses/by/4.0/. Revised at Göteborgs universitet for Isof. Adapted: reformatted; pronunciation audio, pictures, animations and theme links left out; changes listed at https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md#lexin-swedish",
} as const satisfies Omit<Attribution, "url" | "retrievedAt" | "dataset">;

const COLLOQUIAL_SPELLING = "eller vard.";
const IMPERATIVE = "!";

export function lexinUrl(word: string): string {
  return `https://lexin.nada.kth.se/lexin/#searchinfo=both,swe_swe,${encodeURIComponent(word)};`;
}

function joined(label: string, values: string[]): string[] {
  return values.length > 0 ? [`${label}: ${values.join(", ")}`] : [];
}

function alternative(alternate: Variant): string {
  return alternate.spec ? ` ${alternate.spec} ${alternate.text}` : ` (${alternate.text})`;
}

function formText(inflection: Inflection): string {
  const { spec, text } = inflection;
  const base = spec === IMPERATIVE ? `${text}${IMPERATIVE}` : spec ? `${spec} ${text}` : text;
  return `${base}${inflection.alternates.map(alternative).join("")}`;
}

function idiomText(idiom: Idiom): string {
  const styles = idiom.styles.length > 0 ? ` (${idiom.styles.join(", ")})` : "";
  const meaning = idiom.meaning ? ` – ${idiom.meaning}` : "";
  return `Expression: ${idiom.text}${styles}${meaning}`;
}

function entryNotes(entry: StoredEntry): string[] {
  return [
    ...(entry.pronunciations.length > 0
      ? [`Pronunciation: ${entry.pronunciations.map((text) => `[${text}]`).join(" or ")}`]
      : []),
    ...joined("Forms", entry.inflections.map(formText)),
    ...joined("Abbreviation", entry.abbreviations),
    ...joined("See", entry.see),
    ...joined("Compare", entry.compare),
  ];
}

function definitionsOf(sense: StoredSense): string[] {
  const definitions = sense.definitions.length > 0 ? sense.definitions : sense.definitionComments;
  if (sense.qualifiers.length === 0) return definitions;
  const qualifier = `(${sense.qualifiers.join(", ")})`;
  return definitions.map((definition) => `${qualifier} ${definition}`);
}

function toSense(sense: StoredSense, labels: string[], leadingNotes: string[]): Sense {
  const definitionNotes = sense.definitions.length > 0 ? sense.definitionComments : [];
  const qualifierNotes =
    sense.definitions.length + sense.definitionComments.length === 0 ? sense.qualifiers : [];
  return {
    number: sense.number,
    definitions: definitionsOf(sense),
    partOfSpeech: labels,
    register: sense.styles,
    domains: [],
    notes: [
      ...leadingNotes,
      ...qualifierNotes,
      ...definitionNotes,
      ...sense.grammar,
      ...sense.constructions.map((construction) => `Construction: ${construction}`),
      ...sense.explanations.map((explanation) => `Explanation: ${explanation}`),
      ...joined("Opposite", sense.antonyms),
      ...joined("Compare", sense.compare),
      ...joined("Abbreviation", sense.abbreviations),
      ...joined("Compounds", sense.compounds),
      ...sense.idioms.map(idiomText),
    ],
    examples: sense.examples.map((text) => ({ text, translations: [] })),
    synonyms: [],
    translations: [],
  };
}

function writing(text: string, labels: string[] = []): Writing {
  return { text, labels, common: false, priority: [] };
}

function writingsOf(entry: StoredEntry): Writing[] {
  if (entry.spellings.length === 0) return [];
  return [
    writing(entry.headword),
    ...entry.spellings.map((spelling) =>
      writing(spelling.text, spelling.spec === COLLOQUIAL_SPELLING ? ["vardagligt"] : []),
    ),
  ];
}

export function toEntry(
  entry: StoredEntry,
  {
    homonym,
    matchedForm,
    release,
  }: { homonym: number; matchedForm?: MatchedForm; release: string },
): Entry {
  const labels = partOfSpeech(entry.partOfSpeech);
  const leading = entryNotes(entry);
  return {
    id: `lexin:${entry.headword}:${homonym}`,
    headword: entry.headword,
    homonym,
    language: "sv",
    writings: writingsOf(entry),
    readings: [],
    senses: entry.senses.map((sense, position) =>
      toSense(sense, labels, position === 0 ? leading : []),
    ),
    ...(matchedForm ? { matchedForm } : {}),
    source: {
      ...SOURCE,
      dataset: `Lexin: Svenska ord, 4th version, file of ${release}`,
      url: lexinUrl(entry.headword),
      retrievedAt: release,
    },
  };
}
