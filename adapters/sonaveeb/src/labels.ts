import { MORPH_ESTONIAN } from "./morph-labels";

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

const REGISTER: Record<string, string> = {
  aja: "ajalooline",
  inglAm: "Ameerika inglise",
  am: "ametlik",
  inglBr: "Briti inglise",
  eevn: "eestivene",
  slg: "erialasläng",
  hlv: "halvustav",
  hrv: "harv",
  hellitl: "hellitlev",
  liter: "kirjanduslik",
  koh: "kohalik",
  kõnek: "kõnekeelne",
  kõrgst: "kõrgstiil",
  lastek: "lastekeelne",
  luulek: "luulekeelne",
  madalk: "madalkeelne",
  mta: "mitteametlik",
  murd: "murdekeelne",
  nlj: "naljatlev",
  piib: "Piiblis",
  rhv: "rahvapärane",
  släng: "släng",
  sti: "stiilitundlik",
  ettep: "sõnaettepanek",
  teg: "tegelik",
  unar: "unarsõna",
  van: "vananenud",
  Venemaal: "Venemaal",
  vulg: "vulgaarne",
  üldk: "üldkeelne",
  uus: "uus",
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

const MOOD: Record<string, string> = {
  Ind: "indicative",
  Knd: "conditional",
  Kvt: "quotative",
  Imp: "imperative",
};

const TENSE: Record<string, string> = { Pr: "present", Ipf: "simple past", Pt: "past" };

const PERSON: Record<string, string> = {
  Sg1: "1st person singular",
  Sg2: "2nd person singular",
  Sg3: "3rd person singular",
  Pl1: "1st person plural",
  Pl2: "2nd person plural",
  Pl3: "3rd person plural",
  Ps: "personal",
  Ips: "impersonal",
};

const NON_FINITE: Record<string, string> = {
  Sup: "ma-infinitive (supine)",
  SupAb: "supine abessive",
  SupIn: "supine inessive",
  SupEl: "supine elative",
  SupTr: "supine translative",
  SupIps: "impersonal supine",
  Inf: "da-infinitive",
  Ger: "gerund",
  PtsPrPs: "present active participle",
  PtsPrIps: "present passive participle",
  PtsPtPs: "past active participle",
  PtsPtIps: "past passive participle",
  PtsPtPsNeg: "past active participle after a negation",
  PtsPtIpsNeg: "past passive participle after a negation",
  Neg: "negation",
  ID: "indeclinable",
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

export function register(code: string, estonian?: string | null): string {
  return REGISTER[code] ?? estonian ?? code;
}

function englishMorph(morphCode: string): string | undefined {
  const declension = /^(Sg|Pl)(.+)$/.exec(morphCode);
  if (declension) {
    const number = NUMBER[declension[1] ?? ""];
    const grammaticalCase = CASE[declension[2] ?? ""];
    return number && grammaticalCase ? `${number} ${grammaticalCase}` : undefined;
  }
  const finite = /^(Ind|Knd|Kvt|Imp)(Pr|Ipf|Pt)(Sg[123]|Pl[123]|Ps|Ips)(_|N)?$/.exec(morphCode);
  if (finite) {
    const parts = [
      `${MOOD[finite[1] ?? ""]} ${TENSE[finite[2] ?? ""]}`,
      PERSON[finite[3] ?? ""],
      finite[4] ? "after a negation" : undefined,
    ];
    return parts.filter((part) => part !== undefined).join(", ");
  }
  return NON_FINITE[morphCode];
}

export function morphLabelEstonian(morphCode: string, estonian?: string | null): string {
  return estonian ?? MORPH_ESTONIAN[morphCode] ?? morphCode;
}

export function morphLabelEnglish(morphCode: string, estonian?: string | null): string {
  return englishMorph(morphCode) ?? morphLabelEstonian(morphCode, estonian);
}

export function formLabel(morphCode: string, estonian: string | null | undefined): string {
  const english = englishMorph(morphCode);
  const local = morphLabelEstonian(morphCode, estonian);
  if (english && local !== morphCode) return `${english} (${local})`;
  return english ?? local;
}

export function languageTag(code: string): string {
  return LANGUAGE[code] ?? code;
}

const RELATION_GROUP: Record<string, string> = {
  deriv: "Derived words",
  deriv_base: "Derived from",
  posit: "Positive degree",
  komp: "Comparative degree",
  superl: "Superlative degree",
  ühend: "Set expressions",
  "ls-järelosaga": "Compounds ending in this word",
  "ls-esiosaga": "Compounds starting with this word",
  "ls-järelosa": "Last part of this compound",
  "ls-esiosa": "First part of this compound",
  head: "Head word",
};

export function relationGroupName(code: string, otherLanguage: string | undefined): string {
  if (code === "raw") {
    return otherLanguage === undefined
      ? "Similar words"
      : `Possible equivalents in ${otherLanguage}`;
  }
  return RELATION_GROUP[code] ?? code;
}

const COLLOCATION_POS: Record<string, string> = {
  A: "with an adjective",
  S: "with a noun",
  V: "with a verb",
  D: "with an adverb",
  N: "with a numeral",
  H: "with a proper noun",
  K: "with an adposition",
};

export function collocationPartOfSpeech(code: string): string {
  return COLLOCATION_POS[code] ?? code;
}
