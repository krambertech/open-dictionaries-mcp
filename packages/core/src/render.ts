import type { Dictionary, KanjiDictionary } from "./dictionary";
import type {
  Attribution,
  Entry,
  LookupResult,
  Reading,
  Sense,
  Translation,
  Writing,
} from "./entry";
import type { Kanji, KanjiGrade, KanjiResult } from "./kanji";

export function renderLookup(dictionary: Dictionary, result: LookupResult): string {
  if (result.entries.length === 0) {
    const hint = dictionary.matchesInflectedForms
      ? ""
      : " If it is an inflected form, look up its dictionary form instead.";
    return `${dictionary.name} has no ${dictionary.languageName} entry for "${result.query}".${hint}`;
  }
  return result.entries.map(renderEntry).join("\n\n");
}

function renderEntry(entry: Entry): string {
  const heading =
    entry.homonym > 1 ? `## ${entry.headword} (homonym ${entry.homonym})` : `## ${entry.headword}`;
  const matched = entry.matchedForm
    ? [`"${entry.matchedForm.form}" is ${entry.matchedForm.label} of ${entry.headword}.`]
    : [];
  const spellings = [
    entry.writings.length > 0 ? `Written: ${entry.writings.map(renderWriting).join(", ")}` : [],
    entry.readings.length > 0 ? `Readings: ${entry.readings.map(renderReading).join(", ")}` : [],
  ].flat();
  const spellingBlock = spellings.length > 0 ? [spellings.join("\n")] : [];
  return [
    heading,
    ...matched,
    ...spellingBlock,
    ...entry.senses.map(renderSense),
    renderSource(entry.source),
  ].join("\n\n");
}

function withNotes(text: string, notes: string[]): string {
  return notes.length > 0 ? `${text} (${notes.join("; ")})` : text;
}

function renderWriting(writing: Writing): string {
  return withNotes(writing.text, [...(writing.common ? ["common"] : []), ...writing.labels]);
}

function renderReading(reading: Reading): string {
  const scope = !reading.readsWritings
    ? ["not a reading of the written forms"]
    : reading.appliesTo === undefined
      ? []
      : [`only for ${reading.appliesTo.join(", ")}`];
  return withNotes(reading.text, [
    ...(reading.common ? ["common"] : []),
    ...reading.labels,
    ...scope,
  ]);
}

function renderSense(sense: Sense): string {
  const labels = [...sense.partOfSpeech, ...sense.register, sense.proficiency].filter(
    (label) => label !== undefined,
  );
  const restrictedTo = sense.restrictedTo
    ? [...sense.restrictedTo.writings, ...sense.restrictedTo.readings]
    : [];
  const lines = [
    `${sense.number}. ${sense.definitions.join(" / ") || "(no definition)"}`,
    labels.length > 0 ? `   Labels: ${labels.join(", ")}` : undefined,
    sense.domains.length > 0 ? `   Domains: ${sense.domains.join("; ")}` : undefined,
    restrictedTo.length > 0 ? `   Only for: ${restrictedTo.join(", ")}` : undefined,
    sense.notes.length > 0 ? `   Notes: ${sense.notes.join(" | ")}` : undefined,
    sense.examples.length > 0
      ? `   Examples: ${sense.examples.map((example) => example.text).join(" | ")}`
      : undefined,
    sense.synonyms.length > 0 ? `   Synonyms: ${sense.synonyms.join(", ")}` : undefined,
    sense.translations.length > 0
      ? `   Translations: ${renderTranslations(sense.translations)}`
      : undefined,
  ];
  return lines.filter((line) => line !== undefined).join("\n");
}

function renderTranslations(translations: Translation[]): string {
  const byLanguage = Map.groupBy(translations, (translation) => translation.language);
  return [...byLanguage]
    .map(([language, words]) => `${language}: ${words.map((word) => word.text).join(", ")}`)
    .join("; ");
}

export function renderSource(source: Attribution): string {
  const via = source.system === undefined ? source.name : `${source.name} and ${source.system}`;
  const notice = source.notice === undefined ? "" : ` ${source.notice}`;
  return `Source: ${source.dataset}, ${source.publisher}, via ${via}. ${source.license}. ${source.url} (retrieved ${source.retrievedAt})${notice}`;
}

const GRADES: Record<KanjiGrade, string> = {
  1: "kyōiku kanji, taught in elementary school grade 1",
  2: "kyōiku kanji, taught in elementary school grade 2",
  3: "kyōiku kanji, taught in elementary school grade 3",
  4: "kyōiku kanji, taught in elementary school grade 4",
  5: "kyōiku kanji, taught in elementary school grade 5",
  6: "kyōiku kanji, taught in elementary school grade 6",
  8: "jōyō kanji, taught in secondary school",
  9: "jinmeiyō kanji, approved for names",
  10: "jinmeiyō kanji, a variant of a jōyō kanji",
};

export function renderKanjiLookup(kanjiDictionary: KanjiDictionary, result: KanjiResult): string {
  if (result.kanji.length === 0) {
    return `${kanjiDictionary.name} has no kanji in "${result.query}". It describes single kanji; look up words and kana with lookup_word.`;
  }
  const missing =
    result.missing.length > 0
      ? [`Not kanji in ${kanjiDictionary.name}: ${result.missing.join(", ")}`]
      : [];
  return [...result.kanji.map(renderKanji), ...missing].join("\n\n");
}

function renderKanji(kanji: Kanji): string {
  const lines = [
    `## ${kanji.character}`,
    kanji.meanings.length > 0 ? `Meanings: ${kanji.meanings.join("; ")}` : undefined,
    kanji.onReadings.length > 0 ? `On: ${kanji.onReadings.join(", ")}` : undefined,
    kanji.kunReadings.length > 0 ? `Kun: ${kanji.kunReadings.join(", ")}` : undefined,
    kanji.nameReadings.length > 0 ? `Names: ${kanji.nameReadings.join(", ")}` : undefined,
    `Strokes: ${kanji.strokeCount}`,
    kanji.grade === undefined ? undefined : `Grade: ${GRADES[kanji.grade]}`,
    kanji.oldJlptLevel === undefined
      ? undefined
      : `JLPT: level ${kanji.oldJlptLevel} of the four-level test used before 2010 (1 hardest, 4 easiest)`,
    kanji.frequencyRank === undefined
      ? undefined
      : `Frequency: rank ${kanji.frequencyRank} of the 2,500 kanji most used in newspapers (1 is the most used)`,
  ];
  return [lines.filter((line) => line !== undefined).join("\n"), renderSource(kanji.source)].join(
    "\n\n",
  );
}
