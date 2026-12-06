const PART_OF_SPEECH: Record<string, string> = {
  noun: "noun",
  adj: "adjective",
  verb: "verb",
  name: "proper noun",
  adv: "adverb",
  phrase: "phrase",
  abbrev: "abbreviation",
  proverb: "proverb",
  adv_phrase: "adverbial phrase",
  adj_phrase: "adjectival phrase",
  prep_phrase: "prepositional phrase",
  intj: "interjection",
  pron: "pronoun",
  particle: "particle",
  suffix: "suffix",
  prefix: "prefix",
  interfix: "interfix",
  conj: "conjunction",
  prep: "preposition",
  num: "numeral",
  symbol: "symbol",
  contraction: "contraction",
  punct: "punctuation",
  character: "character",
};

export const TRANSLATION_LANGUAGES: ReadonlySet<string> = new Set([
  "en",
  "de",
  "fr",
  "es",
  "it",
  "uk",
  "ru",
  "cs",
]);

const ENTRY_TAGS_LEFT_OUT: ReadonlySet<string> = new Set(["form-of"]);

export function partOfSpeech(pos: string, posTitle: string | null | undefined): string[] {
  const name = PART_OF_SPEECH[pos] ?? posTitle;
  return name === undefined || name === null ? [] : [name];
}

export function grammarLabels(tags: string[]): string[] {
  return tags.filter((tag) => !ENTRY_TAGS_LEFT_OUT.has(tag));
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
  "nonvirile",
  "animate",
  "inanimate",
];

function formTagRank(tag: string): number {
  const rank = FORM_TAG_ORDER.indexOf(tag);
  return rank === -1 ? FORM_TAG_ORDER.length : rank;
}

export function formLabel(tags: string[]): string {
  return tags.toSorted((left, right) => formTagRank(left) - formTagRank(right)).join(" ");
}
