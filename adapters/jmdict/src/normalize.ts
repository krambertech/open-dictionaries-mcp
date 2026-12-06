import type { Entry, Reading, Sense, Writing } from "@open-dictionaries/core";
import type { Entities, RawEntry, RawReading, RawSense, RawWriting } from "./schemas.ts";

export const SOURCE = {
  name: "JMdict",
  publisher: "Electronic Dictionary Research and Development Group",
  license: "CC BY-SA 4.0",
  notice:
    "JMdict is the property of the EDRDG and is used in conformance with the Group's licence: https://www.edrdg.org/edrdg/licence.html. Project: https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project. License: https://creativecommons.org/licenses/by-sa/4.0/. Adapted: reformatted, search-only forms left out; changes listed at https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md#jmdict-japanese",
} as const;

const SEARCH_ONLY = new Set(["sK", "sk"]);
const COMMON = new Set(["news1", "ichi1", "spec1", "spec2", "gai1"]);
const GLOSS_TYPES: Record<string, string> = {
  lit: "literally",
  fig: "figuratively",
  tm: "trademark",
};

export function wwwjdicUrl(headword: string): string {
  return `https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MUJ${encodeURIComponent(headword)}`;
}

export function isShown(form: { info: string[] }): boolean {
  return !form.info.some((code) => SEARCH_ONLY.has(code));
}

const NO_BAND = 99;

export function frequencyRank(entry: RawEntry): [number, number] {
  const tags = [...entry.writings, ...entry.readings].flatMap((form) => form.priority);
  const bands = tags.flatMap((tag) => {
    const band = /^nf(\d{2})$/.exec(tag)?.[1];
    return band === undefined ? [] : [Number(band)];
  });
  const common = tags.some((tag) => COMMON.has(tag));
  return [common ? 0 : 1, bands.length > 0 ? Math.min(...bands) : NO_BAND];
}

function labels(codes: string[], entities: Entities): string[] {
  return codes.map((code) => entities[code] ?? code);
}

function toWriting(writing: RawWriting, entities: Entities): Writing {
  return {
    text: writing.text,
    labels: labels(writing.info, entities),
    common: writing.priority.some((tag) => COMMON.has(tag)),
    priority: writing.priority,
  };
}

function toReading(reading: RawReading, entities: Entities, hasWritings: boolean): Reading {
  return {
    text: reading.text,
    labels: labels(reading.info, entities),
    common: reading.priority.some((tag) => COMMON.has(tag)),
    priority: reading.priority,
    readsWritings: hasWritings && !reading.noKanji,
    ...(reading.restrictedTo.length > 0 ? { appliesTo: reading.restrictedTo } : {}),
  };
}

function gloss(text: string, type: string | undefined): string {
  const marker = type === undefined ? undefined : GLOSS_TYPES[type];
  return marker === undefined ? text : `${text} (${marker})`;
}

function toSense(sense: RawSense, index: number, entities: Entities): Sense {
  const restricted = sense.kanjiOnly.length + sense.readingOnly.length > 0;
  return {
    number: String(index + 1),
    definitions: sense.glosses.map((item) => gloss(item.text, item.type)),
    partOfSpeech: labels(sense.pos, entities),
    register: labels([...sense.misc, ...sense.dialect], entities),
    domains: labels(sense.field, entities),
    ...(restricted
      ? { restrictedTo: { writings: sense.kanjiOnly, readings: sense.readingOnly } }
      : {}),
    notes: sense.info,
    examples: [],
    synonyms: [],
    translations: [],
  };
}

export function headwordOf(entry: RawEntry): string {
  const shown = [...entry.writings.filter(isShown), ...entry.readings.filter(isShown)];
  return shown[0]?.text ?? entry.readings[0]?.text ?? String(entry.seq);
}

export function toEntry(
  entry: RawEntry,
  entities: Entities,
  release: string,
  homonym: number,
): Entry {
  const writings = entry.writings.filter(isShown);
  const headword = headwordOf(entry);
  return {
    id: `jmdict:${entry.seq}`,
    headword,
    homonym,
    language: "ja",
    writings: writings.map((writing) => toWriting(writing, entities)),
    readings: entry.readings
      .filter(isShown)
      .map((reading) => toReading(reading, entities, writings.length > 0)),
    senses: entry.senses.map((sense, index) => toSense(sense, index, entities)),
    source: {
      ...SOURCE,
      dataset: `JMdict_e ${release}`,
      url: wwwjdicUrl(headword),
      retrievedAt: release,
    },
  };
}
