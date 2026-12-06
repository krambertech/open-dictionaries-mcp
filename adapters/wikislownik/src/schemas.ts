import { z } from "zod";

const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);

export const RawExample = z.object({
  text: z.string(),
  ref: z.string().nullish(),
});

export const RawSense = z.object({
  glosses: list(z.string()),
  sense_index: z.string().nullish(),
  tags: list(z.string()),
  raw_tags: list(z.string()),
  topics: list(z.string()),
  notes: list(z.string()),
  examples: list(RawExample),
});
export type RawSense = z.infer<typeof RawSense>;

export const RawForm = z.object({
  form: z.string(),
  tags: list(z.string()),
});
export type RawForm = z.infer<typeof RawForm>;

export const RawLink = z.object({
  word: z.string(),
  sense_index: z.string().nullish(),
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

export const StoredEntry = RawRecord.omit({ lang_code: true, forms: true });
export type StoredEntry = z.infer<typeof StoredEntry>;

export const EntryRow = z.object({
  id: z.number().int(),
  homonym: z.number().int().positive(),
  body: z.string(),
  form: z.string(),
  label: z.string(),
});
export type EntryRow = z.infer<typeof EntryRow>;

export const MetaRow = z.object({ key: z.string(), value: z.string() });
