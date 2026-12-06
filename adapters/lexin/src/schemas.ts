import { z } from "zod";

const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);

export const Variant = z.object({
  text: z.string(),
  spec: z.string().nullish(),
});
export type Variant = z.infer<typeof Variant>;

export const Inflection = Variant.extend({
  form: z.string().nullish(),
  alternates: list(Variant),
});
export type Inflection = z.infer<typeof Inflection>;

export const Idiom = z.object({
  text: z.string(),
  meaning: z.string().nullish(),
  styles: list(z.string()),
});
export type Idiom = z.infer<typeof Idiom>;

export const StoredSense = z.object({
  number: z.string(),
  definitions: list(z.string()),
  definitionComments: list(z.string()),
  styles: list(z.string()),
  qualifiers: list(z.string()),
  grammar: list(z.string()),
  constructions: list(z.string()),
  explanations: list(z.string()),
  examples: list(z.string()),
  idioms: list(Idiom),
  compounds: list(z.string()),
  antonyms: list(z.string()),
  compare: list(z.string()),
  abbreviations: list(z.string()),
});
export type StoredSense = z.infer<typeof StoredSense>;

export const StoredEntry = z.object({
  headword: z.string(),
  partOfSpeech: z.string(),
  pronunciations: list(z.string()),
  spellings: list(Variant),
  inflections: list(Inflection),
  abbreviations: list(z.string()),
  see: list(z.string()),
  compare: list(z.string()),
  senses: z.array(StoredSense).min(1),
});
export type StoredEntry = z.infer<typeof StoredEntry>;

export const EntryRow = z.object({
  homonym: z.number().int().positive(),
  body: z.string(),
  form: z.string(),
  label: z.string(),
});
export type EntryRow = z.infer<typeof EntryRow>;

export const MetaRow = z.object({ key: z.string(), value: z.string() });
