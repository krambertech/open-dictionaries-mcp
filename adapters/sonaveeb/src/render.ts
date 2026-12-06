import { type Card, type CardBlock, type FormCell, renderCard } from "@open-dictionaries/core";
import type {
  CollocationLookup,
  Form,
  FormsLookup,
  LabelledWord,
  Paradigm,
  RelationLookup,
  Sense,
  Word,
  WordLookup,
} from "./answers";
import { collocationPartOfSpeech } from "./labels";

type SenseDetail = Extract<CardBlock, { kind: "sense" }>["details"][number];

const NO_ENTRY = (query: string) => `Sõnaveeb has no Estonian entry for "${query}".`;

function headword(word: { headword: string; homonym: number }): CardBlock {
  return {
    kind: "headword",
    text: word.headword,
    ...(word.homonym > 1 ? { homonym: word.homonym } : {}),
    readings: [],
    labels: [],
  };
}

function tags(label: string, words: readonly LabelledWord[]): SenseDetail {
  return {
    kind: "tags",
    label,
    tags: words.map((word) => ({
      text: word.word,
      labels: word.registers.map((item) => item.name),
    })),
  };
}

function plainTags(label: string, texts: readonly string[]): SenseDetail {
  return { kind: "tags", label, tags: texts.map((text) => ({ text, labels: [] })) };
}

function senseBlock(sense: Sense): CardBlock {
  const labels = [
    ...sense.partsOfSpeech.map((item) => item.name),
    ...sense.registers.map((item) => item.name),
    ...(sense.proficiency ? [sense.proficiency] : []),
  ];
  const details: SenseDetail[] = [
    ...(labels.length > 0 ? [plainTags("Labels", labels)] : []),
    ...(sense.government.length > 0 ? [plainTags("Government", sense.government)] : []),
    ...(sense.grammar.length > 0 ? [plainTags("Grammar", sense.grammar)] : []),
    ...(sense.latives.length > 0 ? [plainTags("Where to", sense.latives)] : []),
    ...(sense.examples.length > 0
      ? [
          {
            kind: "examples" as const,
            label: "Examples",
            examples: sense.examples.map((text) => ({ text })),
          },
        ]
      : []),
    ...(sense.synonyms.length > 0 ? [tags("Synonyms", sense.synonyms)] : []),
    ...sense.translations.map((group) => tags(`Translations (${group.language})`, group.words)),
    ...(sense.collocationCount > 0
      ? [
          {
            kind: "line" as const,
            text: `Collocations: ${sense.collocationCount}, listed by get_collocations`,
          },
        ]
      : []),
  ];
  return { kind: "sense", number: sense.number, definitions: sense.definitions, details };
}

function wordCard(word: Word): Card {
  return [
    headword(word),
    ...(word.matchedForm
      ? [
          {
            kind: "line" as const,
            text: `"${word.matchedForm.form}" is ${word.matchedForm.label} of ${word.headword}.`,
          },
        ]
      : []),
    ...(word.formsNote ? [{ kind: "line" as const, text: `Forms: ${word.formsNote}` }] : []),
    ...word.senses.map(senseBlock),
    ...(word.relatedWordCount > 0
      ? [
          {
            kind: "line" as const,
            text: `Related words: ${word.relatedWordCount}, listed by get_related_words`,
          },
        ]
      : []),
    { kind: "source", source: word.source },
  ];
}

export function renderWordLookup(result: WordLookup): string {
  if (result.words.length === 0) return NO_ENTRY(result.query);
  return result.words.map((word) => renderCard(wordCard(word))).join("\n\n");
}

function cell(form: Form): FormCell {
  return {
    text: form.value,
    ...(form.pronunciation?.includes("`") ? { pronunciation: form.pronunciation } : {}),
  };
}

const DECLENSION = /^(Sg|Pl)(.+)$/;

function caseOf(form: Form): string {
  return DECLENSION.exec(form.morphCode)?.[2] ?? form.morphCode;
}

function declensionTable(paradigm: Paradigm): CardBlock {
  const rows = [...Map.groupBy(paradigm.forms, caseOf)].map(([, forms]) => ({
    label: (forms[0]?.label ?? "").replace(/^(singular|plural) /, ""),
    cells: ["Sg", "Pl"].map((number) =>
      forms.filter((form) => form.morphCode.startsWith(number)).map(cell),
    ),
  }));
  return { kind: "forms", columns: ["singular", "plural"], rows };
}

function formList(paradigm: Paradigm): CardBlock {
  const rows = [...Map.groupBy(paradigm.forms, (form) => form.morphCode)].map(([, forms]) => ({
    label: forms[0]?.label ?? "",
    cells: [forms.map(cell)],
  }));
  return { kind: "forms", columns: ["form"], rows };
}

function paradigmBlocks(paradigm: Paradigm): Card {
  const declined = paradigm.forms.every((form) => DECLENSION.test(form.morphCode));
  const main = [...new Set(paradigm.forms.filter((form) => form.main).map((form) => form.value))];
  return [
    ...(paradigm.inflectionType
      ? [{ kind: "line" as const, text: `Inflection type ${paradigm.inflectionType}` }]
      : []),
    ...(main.length > 0 ? [{ kind: "line" as const, text: `Main forms: ${main.join(", ")}` }] : []),
    declined ? declensionTable(paradigm) : formList(paradigm),
  ];
}

export function renderFormsLookup(result: FormsLookup): string {
  if (result.words.length === 0) {
    return `Sõnaveeb has no word forms for "${result.query}".`;
  }
  return result.words
    .map((word) =>
      renderCard([
        headword(word),
        ...word.paradigms.flatMap(paradigmBlocks),
        { kind: "source", source: word.source },
      ]),
    )
    .join("\n\n");
}

export function renderCollocationLookup(result: CollocationLookup): string {
  if (result.words.length === 0) {
    return `Sõnaveeb lists no collocations for "${result.query}".`;
  }
  return result.words
    .map((word) =>
      renderCard([
        headword(word),
        ...word.senses.map((sense): CardBlock => ({
          kind: "sense",
          number: sense.number,
          definitions: sense.definition ? [sense.definition] : [],
          details: sense.groups.flatMap((group): SenseDetail[] => [
            plainTags(
              `${collocationPartOfSpeech(group.partOfSpeech.code)} (${group.partOfSpeech.name})`,
              group.collocations,
            ),
            ...(group.examples.length > 0
              ? [
                  {
                    kind: "examples" as const,
                    label: "Examples",
                    examples: group.examples.map((text) => ({ text })),
                  },
                ]
              : []),
          ]),
        })),
        { kind: "source", source: word.source },
      ]),
    )
    .join("\n\n");
}

export function renderRelationLookup(result: RelationLookup): string {
  if (result.words.length === 0) {
    return `Sõnaveeb lists no related words for "${result.query}".`;
  }
  return result.words
    .map((word) =>
      renderCard([
        headword(word),
        ...word.groups.map((group): CardBlock => ({
          kind: "tags",
          label: group.name,
          tags: group.words.map((text) => ({ text, labels: [] })),
        })),
        { kind: "source", source: word.source },
      ]),
    )
    .join("\n\n");
}
