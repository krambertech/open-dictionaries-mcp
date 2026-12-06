const PART_OF_SPEECH: Record<string, string> = {
  noun: "noun",
  adj: "adjective",
  verb: "verb",
  name: "proper noun",
  adv: "adverb",
  participle: "participle",
  phrase: "phrase",
  abbrev: "abbreviation",
  proverb: "proverb",
  adv_phrase: "adverbial phrase",
  adj_phrase: "adjectival phrase",
  prep_phrase: "prepositional phrase",
  intj: "interjection",
  pron: "pronoun",
  det: "determiner",
  article: "article",
  particle: "particle",
  suffix: "suffix",
  prefix: "prefix",
  infix: "infix",
  interfix: "interfix",
  circumfix: "circumfix",
  affix: "affix",
  conj: "conjunction",
  prep: "preposition",
  postp: "postposition",
  num: "numeral",
  symbol: "symbol",
  contraction: "contraction",
  onomatopoeia: "onomatopoeia",
  punct: "punctuation",
  character: "character",
};

const UNKNOWN_PART_OF_SPEECH = "unknown";

export const TRANSLATION_LANGUAGES: readonly string[] = [
  "en",
  "de",
  "fr",
  "es",
  "it",
  "uk",
  "ru",
  "cs",
];

export const FORM_OF_TAG = "form-of";

export function partOfSpeech(pos: string, posTitle: string | null | undefined): string[] {
  if (pos === UNKNOWN_PART_OF_SPEECH) return posTitle ? [posTitle] : [];
  const name = PART_OF_SPEECH[pos] ?? posTitle;
  return name === undefined || name === null ? [] : [name];
}

export function withoutFormOf(tags: readonly string[]): string[] {
  return tags.filter((tag) => tag !== FORM_OF_TAG);
}

const FORM_TAG_ORDER = [
  "rare",
  "first-person",
  "second-person",
  "third-person",
  "nominative",
  "genitive",
  "dative",
  "accusative",
  "instrumental",
  "locative",
  "vocative",
  "singular",
  "plural",
  "masculine",
  "feminine",
  "neuter",
  "strong",
  "weak",
  "mixed",
  "present",
  "imperfect",
  "preterite",
  "past",
  "perfect",
  "pluperfect",
  "future",
  "indicative",
  "subjunctive",
  "subjunctive-i",
  "subjunctive-ii",
  "conditional",
  "imperative",
  "infinitive",
  "participle",
  "participle-2",
  "gerund",
  "active",
  "passive",
];

function formTagRank(tag: string): number {
  const rank = FORM_TAG_ORDER.indexOf(tag);
  return rank === -1 ? FORM_TAG_ORDER.length : rank;
}

export function formLabel(tags: readonly string[]): string {
  return [...new Set(tags)]
    .toSorted((left, right) => formTagRank(left) - formTagRank(right))
    .join(" ");
}

function isStrictSubset(small: ReadonlySet<string>, large: ReadonlySet<string>): boolean {
  return small.size < large.size && [...small].every((tag) => large.has(tag));
}

export function mergeLabels(tagSets: readonly (readonly string[])[]): string {
  const sets = tagSets.map((tags) => new Set(tags)).filter((tags) => tags.size > 0);
  const kept = sets.filter((tags) => !sets.some((other) => isStrictSubset(tags, other)));
  return [...new Set(kept.map((tags) => formLabel([...tags])))].join(" or ");
}
