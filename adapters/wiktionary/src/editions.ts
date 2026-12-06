import type { RawForm } from "./schemas.ts";

export interface TaggedForm {
  text: string;
  tags: string[];
}

export interface Edition {
  code: string;
  slug: string;
  name: string;
  languageName: string;
  minEntries: number;
  formsLeftOut: ReadonlySet<string>;
  readForm(form: RawForm): TaggedForm[];
}

const REFERENCE_MARK = /\^\(.*?\)/g;
const PARENTHESES = /\s*\(.*?\)\s*/g;

function plainForm(text: string): string | undefined {
  const plain = text.replace(REFERENCE_MARK, "").replace(PARENTHESES, " ").trim();
  if (!/\p{L}/u.test(plain) || plain.startsWith("-") || plain.includes("…")) return undefined;
  return plain;
}

function oneWord(text: string, tags: string[]): TaggedForm[] {
  return /\s/.test(text) ? [] : [{ text, tags }];
}

const SPANISH_REFLEXIVE = /^(?:me|te|se|nos|os) /;
const MISREAD_PRETERITE = ["present", "perfect"];

function spanishTags(tags: string[]): string[] {
  if (!MISREAD_PRETERITE.every((tag) => tags.includes(tag))) return tags;
  return [...tags.filter((tag) => !MISREAD_PRETERITE.includes(tag)), "preterite"];
}

export function readSpanishForm(form: RawForm): TaggedForm[] {
  const text = plainForm(form.form);
  if (text === undefined) return [];
  return oneWord(text.replace(SPANISH_REFLEXIVE, ""), spanishTags(form.tags));
}

const FRENCH_SUBJECTS: readonly (readonly [RegExp, string[]])[] = [
  [/^(?:je |j’|j')/, ["first-person", "singular"]],
  [/^tu /, ["second-person", "singular"]],
  [/^(?:il\/elle\/on |il |elle |on )/, ["third-person", "singular"]],
  [/^nous /, ["first-person", "plural"]],
  [/^vous /, ["second-person", "plural"]],
  [/^(?:ils\/elles |ils |elles )/, ["third-person", "plural"]],
];
const FRENCH_SUBJUNCTIVE = /^(?:que |qu’|qu')/;
const FRENCH_REFLEXIVE = /^(?:me |m’|m'|te |t’|t'|se |s’|s'|nous |vous )/;

export function readFrenchForm(form: RawForm): TaggedForm[] {
  const text = plainForm(form.form);
  if (text === undefined) return [];
  const clause = text.replace(FRENCH_SUBJUNCTIVE, "");
  for (const [subject, tags] of FRENCH_SUBJECTS) {
    if (subject.test(clause)) {
      const verb = clause.replace(subject, "").replace(FRENCH_REFLEXIVE, "");
      return oneWord(verb, [...tags, ...form.tags]);
    }
  }
  return oneWord(text, form.tags);
}

const GERMAN_SUBJECT = /^(?:ich|du|er\/sie\/es|er|sie|es|wir|ihr) /;

export function readGermanForm(form: RawForm): TaggedForm[] {
  const text = plainForm(form.form.replace(/!$/, ""));
  return text === undefined ? [] : oneWord(text.replace(GERMAN_SUBJECT, ""), form.tags);
}

export const EDITIONS = {
  fr: {
    code: "fr",
    slug: "wiktionnaire",
    name: "Wiktionnaire",
    languageName: "French",
    minEntries: 400_000,
    formsLeftOut: new Set(["multiword-construction"]),
    readForm: readFrenchForm,
  },
  de: {
    code: "de",
    slug: "wiktionary-de",
    name: "German Wiktionary",
    languageName: "German",
    minEntries: 150_000,
    formsLeftOut: new Set(["auxiliary"]),
    readForm: readGermanForm,
  },
  es: {
    code: "es",
    slug: "wikcionario",
    name: "Wikcionario",
    languageName: "Spanish",
    minEntries: 100_000,
    formsLeftOut: new Set(),
    readForm: readSpanishForm,
  },
} as const satisfies Record<string, Edition>;

export type EditionCode = keyof typeof EDITIONS;

export function isEditionCode(code: string): code is EditionCode {
  return Object.hasOwn(EDITIONS, code);
}
