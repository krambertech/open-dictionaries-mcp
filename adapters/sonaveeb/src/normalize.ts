import {
  type Entry,
  type Level,
  Proficiency,
  type Sense,
  type Translation,
} from "@open-dictionaries/core";
import { formLabel, languageTag, partOfSpeech } from "./labels";
import type { Lexeme, Published, Text, WordDetails } from "./schemas";

export const SOURCE = {
  name: "Sõnaveeb",
  publisher: "Eesti Keele Instituut",
  system: "Ekilex",
  license: "CC BY 4.0",
} as const;

const ESTONIAN = "est";

export function isShown(item: Published, level: Level): boolean {
  if (item.public !== true) return false;
  return level === "learner" ? item.wwLite === true : item.wwUnif === true;
}

export function sonaveebUrl(headword: string): string {
  return `https://sonaveeb.ee/search/unif/dlall/dsall/${encodeURIComponent(headword)}`;
}

function estonianTexts(texts: Text[], level: Level): string[] {
  return texts
    .filter((text) => text.lang === ESTONIAN && isShown(text, level))
    .map((text) => text.value);
}

function publishedWords(lexeme: Lexeme): { lang: string; text: string }[] {
  const seen = new Set<string>();
  const words: { lang: string; text: string }[] = [];
  for (const group of lexeme.synonymLangGroups) {
    for (const synonym of group.synonyms) {
      for (const word of synonym.words) {
        const key = `${word.lang}\u0000${word.wordValue}`;
        if (word.lexemePublic !== true || seen.has(key)) continue;
        seen.add(key);
        words.push({ lang: word.lang, text: word.wordValue });
      }
    }
  }
  return words;
}

function toSense(lexeme: Lexeme, level: Level): Sense | undefined {
  const definitions = estonianTexts(lexeme.meaning.definitions, level);
  const examples = estonianTexts(lexeme.usages, level).map((text) => ({ text, translations: [] }));
  if (definitions.length === 0 && examples.length === 0) return undefined;
  const words = publishedWords(lexeme);
  const translations: Translation[] = words
    .filter((word) => word.lang !== ESTONIAN)
    .map((word) => ({ language: languageTag(word.lang), text: word.text }));
  const proficiency = Proficiency.safeParse(lexeme.lexemeProficiencyLevelCode);
  return {
    number: lexeme.levels ?? String(lexeme.lexemeId),
    definitions,
    partOfSpeech: lexeme.pos.map((pos) => partOfSpeech(pos.code, pos.value)),
    register: lexeme.registers.map((register) => register.value ?? register.code),
    domains: [],
    notes: [],
    ...(proficiency.success ? { proficiency: proficiency.data } : {}),
    examples,
    synonyms: words.filter((word) => word.lang === ESTONIAN).map((word) => word.text),
    translations,
  };
}

function matchedForm(details: WordDetails, query: string): Entry["matchedForm"] {
  const wanted = query.toLocaleLowerCase("et");
  if (wanted === details.word.wordValue.toLocaleLowerCase("et")) return undefined;
  for (const paradigm of details.word.paradigms) {
    const form = paradigm.forms.find(
      (candidate) => candidate.value.toLocaleLowerCase("et") === wanted,
    );
    if (form) return { form: form.value, label: formLabel(form.morphCode, form.morphValue) };
  }
  return undefined;
}

export function toEntry(
  details: WordDetails,
  query: string,
  level: Level,
  retrievedAt: string,
): Entry | undefined {
  const lexemes = details.lexemes.filter((lexeme) => isShown(lexeme, level));
  const senses = lexemes.flatMap((lexeme) => toSense(lexeme, level) ?? []);
  if (senses.length === 0) return undefined;
  const headword = details.word.wordValue;
  const form = matchedForm(details, query);
  return {
    id: `sonaveeb:${details.word.wordId}`,
    headword,
    homonym: details.word.homonymNr,
    language: languageTag(details.word.lang),
    writings: [],
    readings: [],
    senses,
    ...(form ? { matchedForm: form } : {}),
    source: {
      ...SOURCE,
      dataset: lexemes[0]?.datasetName ?? "EKI ühendsõnastik",
      url: sonaveebUrl(headword),
      retrievedAt,
    },
  };
}
