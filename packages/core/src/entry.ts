import { z } from "zod";

export const Proficiency = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
export type Proficiency = z.infer<typeof Proficiency>;

export const Level = z.enum(["full", "learner"]);
export type Level = z.infer<typeof Level>;

export const Translation = z.object({
  language: z.string(),
  text: z.string(),
});
export type Translation = z.infer<typeof Translation>;

export const Example = z.object({
  text: z.string(),
  translations: z.array(Translation),
});
export type Example = z.infer<typeof Example>;

export const Sense = z.object({
  number: z.string(),
  definitions: z.array(z.string()),
  partOfSpeech: z.array(z.string()),
  register: z.array(z.string()),
  proficiency: Proficiency.optional(),
  examples: z.array(Example),
  synonyms: z.array(z.string()),
  translations: z.array(Translation),
});
export type Sense = z.infer<typeof Sense>;

export const MatchedForm = z.object({
  form: z.string(),
  label: z.string(),
});
export type MatchedForm = z.infer<typeof MatchedForm>;

export const Attribution = z.object({
  name: z.string(),
  publisher: z.string(),
  dataset: z.string(),
  system: z.string(),
  license: z.literal("CC BY 4.0"),
  url: z.url(),
  retrievedAt: z.iso.date(),
});
export type Attribution = z.infer<typeof Attribution>;

export const Entry = z.object({
  id: z.string(),
  headword: z.string(),
  homonym: z.number().int().positive(),
  language: z.string(),
  senses: z.array(Sense).min(1),
  matchedForm: MatchedForm.optional(),
  source: Attribution,
});
export type Entry = z.infer<typeof Entry>;

export const LookupResult = z.object({
  query: z.string(),
  level: Level,
  entries: z.array(Entry),
});
export type LookupResult = z.infer<typeof LookupResult>;
