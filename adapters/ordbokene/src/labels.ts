import type { Lemma } from "./schemas";

const PART_OF_SPEECH: Record<string, string> = {
  NOUN: "noun",
  VERB: "verb",
  ADJ: "adjective",
  ADP: "preposition",
  PFX: "prefix",
  ADV: "adverb",
  DET: "determiner",
  PROPN: "proper noun",
  ABBR: "abbreviation",
  INTJ: "interjection",
  SYM: "symbol",
  PRON: "pronoun",
  CCONJ: "conjunction",
  SCONJ: "subjunction",
  INFM: "infinitive marker",
  COMPPFX: "in compounds",
};

const GENDERS = [
  ["Masc", "masculine"],
  ["Fem", "feminine"],
  ["Neuter", "neuter"],
] as const;

const FORM_TAGS: [tag: string, label: string][] = [
  ["Pass", "passive"],
  ["Inf", "infinitive"],
  ["Pres", "present tense"],
  ["Past", "past tense"],
  ["Imp", "imperative"],
  ["<PerfPart>", "perfect participle"],
  ["<PresPart>", "present participle"],
  ["<SPass>", "s-passive"],
  ["Cmp", "comparative"],
  ["Sup", "superlative"],
  ["Masc/Fem", "masculine and feminine"],
  ["Masc", "masculine"],
  ["Fem", "feminine"],
  ["Neuter", "neuter"],
  ["Ind", "indefinite"],
  ["Def", "definite"],
  ["Sing", "singular"],
  ["Plur", "plural"],
  ["Nom", "nominative"],
  ["Acc", "accusative"],
];

export function partOfSpeech(lemmas: Lemma[]): string[] {
  const [code] = lemmas[0]?.paradigm_info[0]?.tags ?? [];
  const label = code === undefined ? undefined : PART_OF_SPEECH[code];
  if (label === undefined) return [];
  if (code !== "NOUN") return [label];
  const tags = new Set(
    lemmas.flatMap((lemma) => lemma.paradigm_info.map((paradigm) => paradigm.tags[1])),
  );
  const genders = GENDERS.filter(([tag]) => tags.has(tag)).map(([, gender]) => gender);
  return genders.length > 0 ? [label, genders.join(" or ")] : [label];
}

export function formLabel(tags: string[]): string {
  return FORM_TAGS.filter(([tag]) => tags.includes(tag))
    .map(([, label]) => label)
    .join(" ");
}
