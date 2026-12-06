import {
  COMPOUND_FORM_LABEL,
  COMPOUND_LABEL,
  formLabel,
  HEADWORD_LABEL,
  INFLECTED_LABEL,
  sFormLabel,
  SPELLING_LABEL,
} from "./labels.ts";
import { type Idiom, StoredEntry, type StoredSense, type Variant } from "./schemas.ts";
import { elements, ownText, parseElement, type XmlElement } from "./xml.ts";

const ITALIC_MARKUP = /<\/?i>/g;

export const RANK = { headword: 0, form: 1, compound: 2 } as const;

export interface FormMatch {
  label: string;
  rank: (typeof RANK)[keyof typeof RANK];
}

export interface Article {
  entry: StoredEntry;
  variant: number | undefined;
  forms: Map<string, FormMatch>;
}

const SINGLE_LEXEME = "∙";
const NO_FORM = "–";

function textOf(element: XmlElement): string {
  return ownText(element).replace(ITALIC_MARKUP, "");
}

function withoutBars(text: string): string {
  return text.replaceAll("|", "");
}

function texts(parent: XmlElement, name: string): string[] {
  return elements(parent, name)
    .map(textOf)
    .filter((text) => text.length > 0);
}

function comments(parent: XmlElement, type: string): string[] {
  return elements(parent, "Comment")
    .filter((comment) => comment.attributes.Type === type)
    .map(textOf);
}

function references(parent: XmlElement, type: string): string[] {
  return elements(parent, "Reference")
    .filter((reference) => reference.attributes.Type === type)
    .map((reference) => withoutBars(reference.attributes.Value ?? ""))
    .filter((value) => value.length > 0);
}

function variant(element: XmlElement): Variant {
  return { text: textOf(element), spec: element.attributes.Spec };
}

function idiom(element: XmlElement): Idiom {
  return {
    text: textOf(element),
    meaning: texts(element, "Definition")[0],
    styles: elements(element, "Comment").map(textOf),
  };
}

function constructions(parent: XmlElement): string[] {
  return elements(parent, "Graminfo")
    .toSorted((a, b) => Number(a.attributes.Order ?? 0) - Number(b.attributes.Order ?? 0))
    .map(textOf);
}

function readSense(element: XmlElement, number: string): StoredSense {
  return {
    number,
    definitions: texts(element, "Definition"),
    definitionComments: comments(element, "def"),
    styles: comments(element, "style"),
    qualifiers: comments(element, "general"),
    grammar: texts(element, "Gramcom"),
    constructions: constructions(element),
    explanations: texts(element, "Explanation"),
    examples: texts(element, "Example"),
    idioms: elements(element, "Idiom").map(idiom),
    compounds: texts(element, "Compound").map(withoutBars),
    antonyms: references(element, "antonym"),
    compare: references(element, "compare"),
    abbreviations: texts(element, "Abbreviate"),
  };
}

function readSenses(lemma: XmlElement): StoredSense[] {
  return elements(lemma, "Lexeme").flatMap((lexeme) => {
    const given = lexeme.attributes.Lexemeno ?? SINGLE_LEXEME;
    const number = given === SINGLE_LEXEME ? "1" : given;
    const cycles = elements(lexeme, "Cycle").map((cycle, position) =>
      readSense(cycle, `${number}.${position + 1}`),
    );
    return [readSense(lexeme, number), ...cycles];
  });
}

function untypedIndex(parent: XmlElement): string[] {
  return elements(parent, "Index")
    .filter((index) => index.attributes.Type === undefined)
    .map((index) => index.attributes.Value ?? "")
    .filter((value) => value.length > 0);
}

function inflectionLabels(entry: StoredEntry): Map<string, Set<string>> {
  const labels = new Map<string, Set<string>>();
  for (const inflection of entry.inflections) {
    const label = formLabel(inflection.form);
    for (const text of [inflection.text, ...inflection.alternates.map((alt) => alt.text)]) {
      if (text === NO_FORM || text.length === 0) continue;
      labels.set(text, (labels.get(text) ?? new Set()).add(label));
    }
  }
  return labels;
}

function lemmaFormLabel(
  value: string,
  entry: StoredEntry,
  inflected: Map<string, Set<string>>,
): string {
  if (value === entry.headword) return HEADWORD_LABEL;
  if (entry.spellings.some((spelling) => spelling.text === value)) return SPELLING_LABEL;
  const labels = inflected.get(value);
  if (labels) return [...labels].join(" or ");
  if (value.endsWith("s")) {
    const base = value.slice(0, -1);
    if (base === entry.headword) return sFormLabel(entry.partOfSpeech, HEADWORD_LABEL);
    const baseLabels = inflected.get(base);
    if (baseLabels) {
      return [...baseLabels].map((label) => sFormLabel(entry.partOfSpeech, label)).join(" or ");
    }
  }
  return INFLECTED_LABEL;
}

function compoundLabel(value: string, entry: StoredEntry): string {
  const compounds = entry.senses.flatMap((sense) => sense.compounds);
  return compounds.includes(value) ? COMPOUND_LABEL : COMPOUND_FORM_LABEL;
}

function readForms(lemma: XmlElement, entry: StoredEntry): Map<string, FormMatch> {
  const forms = new Map<string, FormMatch>();
  function add(text: string, match: FormMatch): void {
    const known = forms.get(text);
    if (known === undefined || match.rank < known.rank) {
      forms.set(text, match);
    } else if (match.rank === known.rank && !known.label.split(" or ").includes(match.label)) {
      forms.set(text, { label: `${known.label} or ${match.label}`, rank: known.rank });
    }
  }

  add(entry.headword, { label: HEADWORD_LABEL, rank: RANK.headword });
  const inflected = inflectionLabels(entry);
  for (const value of untypedIndex(lemma)) {
    const label = lemmaFormLabel(value, entry, inflected);
    add(value, { label, rank: label === HEADWORD_LABEL ? RANK.headword : RANK.form });
  }
  for (const lexeme of elements(lemma, "Lexeme")) {
    for (const value of [lexeme, ...elements(lexeme, "Cycle")].flatMap(untypedIndex)) {
      add(value, { label: compoundLabel(value, entry), rank: RANK.compound });
    }
  }
  return forms;
}

export function headwordOf(articleXml: string): string {
  return withoutBars(/<Lemma\b[^>]*\sValue="([^"]*)"/.exec(articleXml)?.[1] ?? "(no headword)");
}

export function readArticle(articleXml: string): Article | undefined {
  const article = parseElement(articleXml);
  const [lemma] = elements(article, "Lemma");
  if (lemma === undefined) throw new SyntaxError("no Lemma");
  const senses = readSenses(lemma);
  if (senses.length === 0) return undefined;

  const [phonetic] = elements(lemma, "Phonetic");
  const entry = StoredEntry.parse({
    headword: withoutBars(lemma.attributes.Value ?? ""),
    partOfSpeech: lemma.attributes.Type,
    pronunciations: phonetic
      ? [textOf(phonetic), ...texts(phonetic, "Alternate")].filter((text) => text.length > 0)
      : [],
    spellings: elements(lemma, "Alternate").map((alternate) => ({
      ...variant(alternate),
      text: withoutBars(textOf(alternate)),
    })),
    inflections: elements(lemma, "Inflection").map((inflection) => ({
      ...variant(inflection),
      form: inflection.attributes.Form,
      alternates: elements(inflection, "Alternate").map(variant),
    })),
    abbreviations: texts(lemma, "Abbreviate"),
    see: references(lemma, "see"),
    compare: references(lemma, "compare"),
    senses,
  });
  if (entry.headword.length === 0) throw new SyntaxError("no Value");

  const number = Number.parseInt(lemma.attributes.Variant ?? "", 10);
  return {
    entry,
    variant: number > 0 ? number : undefined,
    forms: readForms(lemma, entry),
  };
}
