import { Attribution, Level, Proficiency } from "@open-dictionaries/core";
import { z } from "zod";

export const Label = z.object({
  code: z.string().describe("Ekilex classifier code."),
  name: z.string().describe("The label as Sõnaveeb shows it."),
});
export type Label = z.infer<typeof Label>;

export const LabelledWord = z.object({
  word: z.string(),
  registers: z.array(Label),
});
export type LabelledWord = z.infer<typeof LabelledWord>;

export const TranslationGroup = z.object({
  language: z.string().describe("BCP 47 language tag, such as en or ru."),
  words: z.array(LabelledWord),
});
export type TranslationGroup = z.infer<typeof TranslationGroup>;

export const WordRef = z.object({
  wordId: z.number().int(),
  headword: z.string(),
  homonym: z.number().int().positive(),
});

export const MatchedForm = z.object({
  form: z.string(),
  morphCode: z.string(),
  label: z.string(),
});

export const Sense = z.object({
  lexemeId: z.number().int(),
  number: z.string().describe('Sense number as Sõnaveeb shows it, such as "1" or "1.2".'),
  definitions: z.array(z.string()),
  partsOfSpeech: z.array(Label),
  registers: z.array(Label),
  proficiency: Proficiency.optional(),
  government: z
    .array(z.string())
    .describe('Rektsioon: the case or construction the word takes, such as "kuhu" or "millega".'),
  grammar: z.array(z.string()).describe("Notes on how the word is used in this sense."),
  latives: z.array(z.string()).describe('Where-to forms Sõnaveeb shows learners, such as "majja".'),
  examples: z.array(z.string()),
  synonyms: z.array(LabelledWord),
  translations: z.array(TranslationGroup),
  collocationCount: z.number().int().nonnegative(),
});
export type Sense = z.infer<typeof Sense>;

export const Word = WordRef.extend({
  matchedForm: MatchedForm.optional(),
  formsNote: z.string().optional(),
  senses: z.array(Sense).min(1),
  relatedWordCount: z.number().int().nonnegative(),
  source: Attribution,
});
export type Word = z.infer<typeof Word>;

export const WordLookup = z.object({
  query: z.string(),
  level: Level,
  words: z.array(Word),
});
export type WordLookup = z.infer<typeof WordLookup>;

export const Form = z.object({
  morphCode: z.string(),
  label: z.string(),
  labelEstonian: z.string(),
  value: z.string(),
  pronunciation: z
    .string()
    .optional()
    .describe(
      "Ekilex's display form: ` before a stressed syllable in the third quantity, [ before an inflectional ending.",
    ),
  main: z.boolean().describe("Ekilex marks it as a principal form, display level 1."),
  variant: z.boolean().describe("A parallel form Sõnaveeb shows in brackets."),
  groups: z
    .array(z.string())
    .describe("Sõnaveeb's headings for the form, such as kindel kõneviis."),
});
export type Form = z.infer<typeof Form>;

export const Paradigm = z.object({
  inflectionType: z.string().optional(),
  wordClass: z.string().optional(),
  forms: z.array(Form).min(1),
});
export type Paradigm = z.infer<typeof Paradigm>;

export const WordForms = WordRef.extend({
  paradigms: z.array(Paradigm).min(1),
  source: Attribution,
});
export type WordForms = z.infer<typeof WordForms>;

export const FormsLookup = z.object({
  query: z.string(),
  words: z.array(WordForms),
});
export type FormsLookup = z.infer<typeof FormsLookup>;

export const CollocationGroup = z.object({
  partOfSpeech: Label.describe("The part of speech of the neighbouring word."),
  relation: z.string().describe("Ekilex's relation group code, such as Adj_modifier."),
  collocations: z.array(z.string()),
  examples: z.array(z.string()),
});
export type CollocationGroup = z.infer<typeof CollocationGroup>;

export const SenseCollocations = z.object({
  number: z.string(),
  definition: z.string().optional(),
  groups: z.array(CollocationGroup).min(1),
});
export type SenseCollocations = z.infer<typeof SenseCollocations>;

export const WordCollocations = WordRef.extend({
  senses: z.array(SenseCollocations).min(1),
  source: Attribution,
});
export type WordCollocations = z.infer<typeof WordCollocations>;

export const CollocationLookup = z.object({
  query: z.string(),
  words: z.array(WordCollocations),
});
export type CollocationLookup = z.infer<typeof CollocationLookup>;

export const RelationGroup = z.object({
  type: z.string().describe("Ekilex's word relation type, such as ühend or ls-järelosaga."),
  name: z.string(),
  language: z.string().optional(),
  words: z.array(z.string()).min(1),
});
export type RelationGroup = z.infer<typeof RelationGroup>;

export const WordRelations = WordRef.extend({
  groups: z.array(RelationGroup).min(1),
  source: Attribution,
});
export type WordRelations = z.infer<typeof WordRelations>;

export const RelationLookup = z.object({
  query: z.string(),
  level: Level,
  words: z.array(WordRelations),
});
export type RelationLookup = z.infer<typeof RelationLookup>;
