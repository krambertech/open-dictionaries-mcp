import type { Dictionary } from "./dictionary";
import type { Attribution, Entry, LookupResult, Sense, Translation } from "./entry";

export function renderLookup(dictionary: Dictionary, result: LookupResult): string {
  if (result.entries.length === 0) {
    return `${dictionary.name} has no ${dictionary.languageName} entry for "${result.query}".`;
  }
  return result.entries.map(renderEntry).join("\n\n");
}

function renderEntry(entry: Entry): string {
  const heading =
    entry.homonym > 1 ? `## ${entry.headword} (homonym ${entry.homonym})` : `## ${entry.headword}`;
  const matched = entry.matchedForm
    ? [`"${entry.matchedForm.form}" is ${entry.matchedForm.label} of ${entry.headword}.`]
    : [];
  return [heading, ...matched, ...entry.senses.map(renderSense), renderSource(entry.source)].join(
    "\n\n",
  );
}

function renderSense(sense: Sense): string {
  const labels = [...sense.partOfSpeech, ...sense.register, sense.proficiency].filter(
    (label) => label !== undefined,
  );
  const lines = [
    `${sense.number}. ${sense.definitions.join(" / ") || "(no definition)"}`,
    labels.length > 0 ? `   Labels: ${labels.join(", ")}` : undefined,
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
  return `Source: ${source.dataset}, ${source.publisher}, via ${source.name} and ${source.system}. ${source.license}. ${source.url} (retrieved ${source.retrievedAt})`;
}
