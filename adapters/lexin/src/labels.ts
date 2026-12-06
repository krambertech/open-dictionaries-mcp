const PART_OF_SPEECH: Record<string, string[]> = {
  "subst.": ["noun"],
  "subst. plural": ["noun", "plural only"],
  "subst. bestämd form singular": ["noun", "definite singular only"],
  "subst. bestämd form plural": ["noun", "definite plural only"],
  "subst., ingen böjning": ["noun", "not inflected"],
  verb: ["verb"],
  "verb, ingen böjning": ["verb", "not inflected"],
  "adj.": ["adjective"],
  "adj., ingen böjning": ["adjective", "not inflected"],
  "adj. och adv.": ["adjective", "adverb"],
  "adv.": ["adverb"],
  "adv. och pron.": ["adverb", "pronoun"],
  "adv., konj. och prep.": ["adverb", "conjunction", "preposition"],
  namn: ["proper noun"],
  "pron.": ["pronoun"],
  förled: ["first part of compounds"],
  "prep.": ["preposition"],
  "räkn.": ["numeral"],
  "interj.": ["interjection"],
  "förk.": ["abbreviation"],
  "konj.": ["conjunction"],
  "bestämd artikel": ["definite article"],
  "bestämd artikel och pron.": ["definite article", "pronoun"],
  "obestämd artikel": ["indefinite article"],
  infinitivmärke: ["infinitive marker"],
};

const FORM: Record<string, string> = {
  "best.f.sing.": "definite singular",
  "obest.f.pl.": "indefinite plural",
  "best.f.pl.": "definite plural",
  infinitiv: "infinitive",
  imperfekt: "past tense",
  supinum: "supine",
  "perf.part.": "past participle",
  imperativ: "imperative",
  tform: "neuter singular",
  aform: "definite or plural",
  komparativ: "comparative",
  superlativ: "superlative",
  maskulinum: "masculine",
};

export const HEADWORD_LABEL = "";
export const SPELLING_LABEL = "a spelling variant";
export const ABBREVIATION_LABEL = "an abbreviation";
export const CROSS_REFERENCE_LABEL = "another form";
export const INFLECTED_LABEL = "an inflected form";
export const COMPOUND_LABEL = "a compound";
export const COMPOUND_FORM_LABEL = "a form of a compound";

export function partOfSpeech(type: string): string[] {
  return PART_OF_SPEECH[type] ?? [type];
}

export function formLabel(form: string | null | undefined): string {
  return (form && FORM[form]) || INFLECTED_LABEL;
}

export function sFormLabel(type: string, base: string): string {
  if (base === INFLECTED_LABEL) return INFLECTED_LABEL;
  const kind = partOfSpeech(type).includes("verb") ? "passive" : "genitive";
  return base === HEADWORD_LABEL ? kind : `${kind} ${base}`;
}
