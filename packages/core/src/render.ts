import type { Dictionary } from "./dictionary";
import type {
  Attribution,
  Entry,
  LookupResult,
  Reading,
  Sense,
  Translation,
  Writing,
} from "./entry";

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
