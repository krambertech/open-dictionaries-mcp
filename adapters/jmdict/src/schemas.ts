import { z } from "zod";

const list = z.array(z.string()).default([]);

export const RawWriting = z.object({
  text: z.string(),
  info: list,
  priority: list,
});

export const RawReading = z.object({
  text: z.string(),
  noKanji: z.boolean().default(false),
  restrictedTo: list,
  info: list,
  priority: list,
});

export const RawGloss = z.object({
  text: z.string(),
  type: z.string().optional(),
});

export const RawSense = z.object({
  kanjiOnly: list,
  readingOnly: list,
  pos: list,
  field: list,
  misc: list,
  dialect: list,
  info: list,
  glosses: z.array(RawGloss).default([]),
});

export const RawEntry = z.object({
  seq: z.number().int().positive(),
  writings: z.array(RawWriting).default([]),
  readings: z.array(RawReading).min(1),
  senses: z.array(RawSense).min(1),
});
export type RawEntry = z.infer<typeof RawEntry>;
export type RawWriting = z.infer<typeof RawWriting>;
export type RawReading = z.infer<typeof RawReading>;
export type RawSense = z.infer<typeof RawSense>;

export const Entities = z.record(z.string(), z.string());
export type Entities = z.infer<typeof Entities>;

export const EntryRow = z.object({ body: z.string() });
export const MetaRow = z.object({ key: z.string(), value: z.string() });

export const RawKanji = z.object({
  literal: z.string().min(1),
  on: list,
  kun: list,
  nanori: list,
  meanings: list,
  strokeCount: z.number().int().positive(),
  grade: z.number().int().positive().optional(),
  jlpt: z.number().int().positive().optional(),
  freq: z.number().int().positive().optional(),
});
export type RawKanji = z.infer<typeof RawKanji>;

export const KanjiRow = z.object({ body: z.string() });
