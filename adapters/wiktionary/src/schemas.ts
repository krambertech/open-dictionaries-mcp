import { z } from "zod";

const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);

const senseIndex = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value) => (value === null || value === undefined ? undefined : String(value)));

export const RawExample = z.object({
  text: z.string(),
  ref: z.string().nullish(),
});
export type RawExample = z.infer<typeof RawExample>;

export const RawFormOf = z.object({ word: z.string() });

export const RawSense = z.object({
  glosses: list(z.string()),
  sense_index: senseIndex,
  tags: list(z.string()),
  raw_tags: list(z.string()),
  topics: list(z.string()),
  examples: list(RawExample),
  form_of: list(RawFormOf),
});
export type RawSense = z.infer<typeof RawSense>;

export const RawForm = z.object({
  form: z.string(),
  tags: list(z.string()),
});
export type RawForm = z.infer<typeof RawForm>;

export const RawLink = z.object({
  word: z.string(),
  sense_index: senseIndex,
});

export const RawTranslation = RawLink.extend({ lang_code: z.string() });

export const RawRecord = z.object({
  word: z.string(),
  lang_code: z.string(),
  pos: z.string(),
  pos_title: z.string().nullish(),
  tags: list(z.string()),
  senses: list(RawSense),
  forms: list(RawForm),
  synonyms: list(RawLink),
  translations: list(RawTranslation),
});
export type RawRecord = z.infer<typeof RawRecord>;

export const StoredSense = RawSense.omit({ form_of: true });

export const StoredEntry = RawRecord.omit({ lang_code: true, forms: true }).extend({
  senses: list(StoredSense),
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
