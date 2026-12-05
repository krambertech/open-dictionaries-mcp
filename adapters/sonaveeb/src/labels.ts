const PART_OF_SPEECH: Record<string, string> = {
  s: "noun",
  v: "verb",
  adj: "adjective",
  adv: "adverb",
  prop: "proper noun",
  num: "numeral",
  pron: "pronoun",
  interj: "interjection",
  adp: "adposition",
  postp: "postposition",
  prep: "preposition",
  konj: "conjunction",
  abr: "abbreviation",
  prf: "prefix",
  suf: "suffix",
};

const NUMBER: Record<string, string> = { Sg: "singular", Pl: "plural" };

const CASE: Record<string, string> = {
  N: "nominative",
  G: "genitive",
  P: "partitive",
  Adt: "short illative",
  Ill: "illative",
  In: "inessive",
  El: "elative",
  All: "allative",
  Ad: "adessive",
  Abl: "ablative",
  Tr: "translative",
  Ter: "terminative",
  Es: "essive",
  Ab: "abessive",
  Kom: "comitative",
};

const LANGUAGE: Record<string, string> = {
  est: "et",
  eng: "en",
  rus: "ru",
  fra: "fr",
  ukr: "uk",
  fin: "fi",
  deu: "de",
  lav: "lv",
};

export function partOfSpeech(code: string, estonian: string | null | undefined): string {
  return PART_OF_SPEECH[code] ?? estonian ?? code;
}

export function formLabel(morphCode: string, estonian: string | null | undefined): string {
  const match = /^(Sg|Pl)(.+)$/.exec(morphCode);
  const number = match ? NUMBER[match[1] ?? ""] : undefined;
  const grammaticalCase = match ? CASE[match[2] ?? ""] : undefined;
  const english = number && grammaticalCase ? `${number} ${grammaticalCase}` : undefined;
  if (english && estonian) return `${english} (${estonian})`;
  return english ?? estonian ?? morphCode;
}

export function languageTag(code: string): string {
  return LANGUAGE[code] ?? code;
}
