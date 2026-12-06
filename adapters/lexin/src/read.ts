import {
  COMPOUND_FORM_LABEL,
  COMPOUND_LABEL,
  formLabel,
  HEADWORD_LABEL,
  INFLECTED_LABEL,
  ABBREVIATION_LABEL,
  sFormLabel,
  SPELLING_LABEL,
} from "./labels.ts";
import { type Idiom, StoredEntry, type StoredSense, type Variant } from "./schemas.ts";
import { elements, ownText, parseElement, type XmlElement } from "./xml.ts";

const ITALIC_MARKUP = /<\/?i>/g;

export const RANK = { headword: 0, form: 1, compound: 2 } as const;

type Rank = (typeof RANK)[keyof typeof RANK];

export interface FormMatch {
  label: string;
  rank: Rank;
}

export interface Article {
  entry: StoredEntry;
  variant: number | undefined;
  forms: Map<string, FormMatch>;
}

export interface Target {
  headword: string;
  homonym: number | undefined;
}

export interface CrossReference {
  word: string;
  targets: Target[];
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

function referencesOf(parent: XmlElement, type: string): XmlElement[] {
  return elements(parent, "Reference").filter(
    (reference) => reference.attributes.Type === type && (reference.attributes.Value ?? "") !== "",
  );
}

function references(parent: XmlElement, type: string): string[] {
  return referencesOf(parent, type).map((reference) => {
    const value = withoutBars(reference.attributes.Value ?? "");
    const spec = reference.attributes.Spec;
    return spec ? `${value} (${spec})` : value;
  });
}

function positiveNumber(text: string | undefined): number | undefined {
  const number = Number.parseInt(text ?? "", 10);
  return number > 0 ? number : undefined;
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
  return elements(lemma, "Lexeme").flatMap((lexeme, position) => {
    const given = lexeme.attributes.Lexemeno ?? SINGLE_LEXEME;
    const number = given === SINGLE_LEXEME ? String(position + 1) : given;
    const cycles = elements(lexeme, "Cycle").map((cycle, cyclePosition) =>
      readSense(cycle, `${number}.${cyclePosition + 1}`),
    );
    return [readSense(lexeme, number), ...cycles];
  });
}

function untypedIndex(parent: XmlElement): string[] {
  return elements(parent, "Index")
    .filter((index) => index.attributes.Type === undefined)
    .map((index) => withoutBars(index.attributes.Value ?? ""))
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
): string[] {
  if (value === entry.headword) return [HEADWORD_LABEL];
  if (entry.spellings.some((spelling) => spelling.text === value)) return [SPELLING_LABEL];
  if (entry.abbreviations.includes(value)) return [ABBREVIATION_LABEL];
  const labels = inflected.get(value);
  if (labels) return [...labels];
  if (value.endsWith("s")) {
    const base = value.slice(0, -1);
    if (base === entry.headword) return [sFormLabel(entry.partOfSpeech, HEADWORD_LABEL)];
    const baseLabels = inflected.get(base);
    if (baseLabels) return [...baseLabels].map((label) => sFormLabel(entry.partOfSpeech, label));
  }
  return [INFLECTED_LABEL];
}

function compoundLabel(value: string, entry: StoredEntry): string {
  if (entry.senses.some((sense) => sense.abbreviations.includes(value))) return ABBREVIATION_LABEL;
  const compounds = entry.senses.flatMap((sense) => sense.compounds);
  return compounds.includes(value) ? COMPOUND_LABEL : COMPOUND_FORM_LABEL;
}

function readForms(lemma: XmlElement, entry: StoredEntry): Map<string, FormMatch> {
  const found = new Map<string, { labels: Set<string>; rank: Rank }>();
  function add(text: string, labels: string[], rank: Rank): void {
    const known = found.get(text);
    if (known === undefined || rank < known.rank) {
      found.set(text, { labels: new Set(labels), rank });
    } else if (rank === known.rank) {
      for (const label of labels) known.labels.add(label);
    }
  }

  add(entry.headword, [HEADWORD_LABEL], RANK.headword);
  const inflected = inflectionLabels(entry);
  for (const value of untypedIndex(lemma)) {
    const labels = lemmaFormLabel(value, entry, inflected);
    add(value, labels, labels.includes(HEADWORD_LABEL) ? RANK.headword : RANK.form);
  }
  for (const lexeme of elements(lemma, "Lexeme")) {
    for (const value of [lexeme, ...elements(lexeme, "Cycle")].flatMap(untypedIndex)) {
      add(value, [compoundLabel(value, entry)], RANK.compound);
    }
  }
  return new Map(
    [...found].map(([text, { labels, rank }]) => [text, { label: [...labels].join(" or "), rank }]),
  );
}

export function headwordOf(articleXml: string): string {
  return withoutBars(/<Lemma\b[^>]*\sValue="([^"]*)"/.exec(articleXml)?.[1] ?? "(no headword)");
}

export function readArticle(articleXml: string): Article | CrossReference {
  const article = parseElement(articleXml);
  const [lemma] = elements(article, "Lemma");
  if (lemma === undefined) throw new SyntaxError("no Lemma");
  const senses = readSenses(lemma);
  if (senses.length === 0) {
    return {
      word: withoutBars(lemma.attributes.Value ?? ""),
      targets: referencesOf(lemma, "see").map((reference) => ({
        headword: withoutBars(reference.attributes.Value ?? ""),
        homonym: positiveNumber(reference.attributes.Lemmano),
      })),
    };
  }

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

  return {
    entry,
    variant: positiveNumber(lemma.attributes.Variant),
    forms: readForms(lemma, entry),
  };
}
