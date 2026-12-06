import { z } from "zod";
import { Attribution } from "./entry";

export const KanjiGrade = z
  .union([z.number().int().min(1).max(6), z.literal(8), z.literal(9), z.literal(10)])
  .describe(
    "1 to 6: kyōiku kanji taught in that elementary school grade. 8: the other jōyō kanji, taught in secondary school. 9: jinmeiyō kanji, approved for names. 10: jinmeiyō kanji that is a variant of a jōyō kanji.",
  );
export type KanjiGrade = z.infer<typeof KanjiGrade>;

export const OldJlptLevel = z
  .number()
  .int()
  .min(1)
  .max(4)
  .describe(
    "Level of the four-level JLPT used before 2010: 1 is the most advanced, 4 the most elementary.",
  );
export type OldJlptLevel = z.infer<typeof OldJlptLevel>;

export const Kanji = z.object({
  character: z.string(),
  onReadings: z.array(z.string()).describe("On readings, in katakana."),
  kunReadings: z
    .array(z.string())
    .describe("Kun readings, in hiragana. '.' separates okurigana and '-' marks an affix."),
  nameReadings: z.array(z.string()).describe("Nanori: readings used only in names."),
  meanings: z.array(z.string()),
  strokeCount: z.number().int().positive(),
  grade: KanjiGrade.optional(),
  oldJlptLevel: OldJlptLevel.optional(),
  frequencyRank: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Rank among the 2,500 kanji most used in newspapers; 1 is the most frequent."),
  source: Attribution,
});
export type Kanji = z.infer<typeof Kanji>;

export const KanjiResult = z.object({
  query: z.string(),
  kanji: z.array(Kanji),
  missing: z.array(z.string()),
});
export type KanjiResult = z.infer<typeof KanjiResult>;
