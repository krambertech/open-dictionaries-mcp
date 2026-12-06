import type {
  Attribution,
  Entry,
  MatchedForm,
  Reading,
  Sense,
  Writing,
} from "@open-dictionaries/core";
import type { CedictLine } from "./parse.ts";
import { withToneMarks } from "./pinyin.ts";

export const SOURCE = {
  name: "CC-CEDICT",
  publisher: "MDBG and the CC-CEDICT editors",
  license: "CC BY-SA 4.0",
  notice:
    "CC-CEDICT continues CEDICT by Paul Andrew Denisowski and is published by MDBG: https://www.mdbg.net/chinese/dictionary?page=cc-cedict. License: https://creativecommons.org/licenses/by-sa/4.0/; this answer is shared under the same license. Adapted: pinyin shown with tone marks, classifiers moved to notes, Taiwan pronunciations shown as readings; changes listed at https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md#cc-cedict-chinese",
} as const satisfies Omit<Attribution, "url" | "retrievedAt" | "dataset">;

const CLASSIFIERS = /^CL:(.+)$/;
export const TAIWAN_PRONUNCIATION = /^Taiwan pr\. \[([^\]]+)\]$/;

export function mdbgUrl(simplified: string): string {
  return `https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=${encodeURIComponent(simplified)}`;
}

export function entryId(line: CedictLine): string {
  return `cedict:${line.traditional}:${line.simplified}:${line.pinyin}`;
}

function writing(text: string, labels: string[]): Writing {
  return { text, labels, common: false, priority: [] };
}

function writings(line: CedictLine): Writing[] {
  if (line.traditional === line.simplified) {
    return [writing(line.simplified, ["simplified", "traditional"])];
  }
  return [writing(line.simplified, ["simplified"]), writing(line.traditional, ["traditional"])];
}

function reading(numbered: string, labels: string[]): Reading {
  return {
    text: withToneMarks(numbered),
    labels: [numbered, ...labels],
    common: false,
    priority: [],
    readsWritings: true,
  };
}

function classifierNote(list: string): string {
  return `classifiers: ${list.split(",").join(", ")}`;
}

function sense(definition: string, number: number): Sense {
  return {
    number: String(number),
    definitions: [definition],
    partOfSpeech: [],
    register: [],
    domains: [],
    notes: [],
    examples: [],
    synonyms: [],
    translations: [],
  };
}

export interface Parts {
  senses: Sense[];
  readings: Reading[];
}

export function partsOf(line: CedictLine): Parts {
  const senses: Sense[] = [];
  const readings = [reading(line.pinyin, [])];
  const waitingNotes: string[] = [];
  for (const definition of line.definitions) {
    const classifiers = CLASSIFIERS.exec(definition)?.[1];
    const taiwan = TAIWAN_PRONUNCIATION.exec(definition)?.[1];
    if (classifiers !== undefined) {
      const previous = senses.at(-1);
      if (previous) previous.notes.push(classifierNote(classifiers));
      else waitingNotes.push(classifierNote(classifiers));
    } else if (taiwan !== undefined) {
      readings.push(reading(taiwan, ["Taiwan"]));
    } else {
      const next = sense(definition, senses.length + 1);
      next.notes.push(...waitingNotes.splice(0));
      senses.push(next);
    }
  }
  return { senses, readings };
}

export interface EntryContext {
  homonym: number;
  release: string;
  matchedForm?: MatchedForm;
}

export function toEntry(line: CedictLine, context: EntryContext): Entry | undefined {
  const { senses, readings } = partsOf(line);
  if (senses.length === 0) return undefined;
  return {
    id: entryId(line),
    headword: line.simplified,
    homonym: context.homonym,
    language: "zh",
    writings: writings(line),
    readings,
    senses,
    ...(context.matchedForm ? { matchedForm: context.matchedForm } : {}),
    source: {
      ...SOURCE,
      dataset: `CC-CEDICT ${context.release}`,
      url: mdbgUrl(line.simplified),
      retrievedAt: context.release,
    },
  };
}
