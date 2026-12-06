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
  domains: z.array(z.string()),
  proficiency: Proficiency.optional(),
  restrictedTo: z
    .object({ writings: z.array(z.string()), readings: z.array(z.string()) })
    .refine((scope) => scope.writings.length + scope.readings.length > 0)
    .optional(),
  notes: z.array(z.string()),
  examples: z.array(Example),
  synonyms: z.array(z.string()),
  translations: z.array(Translation),
});
export type Sense = z.infer<typeof Sense>;

export const Writing = z.object({
  text: z.string(),
  labels: z.array(z.string()),
  common: z.boolean(),
  priority: z.array(z.string()),
});
export type Writing = z.infer<typeof Writing>;

export const Reading = z.object({
  text: z.string(),
  labels: z.array(z.string()),
  common: z.boolean(),
  priority: z.array(z.string()),
  readsWritings: z.boolean(),
  appliesTo: z.array(z.string()).min(1).optional(),
});
export type Reading = z.infer<typeof Reading>;

export const MatchedForm = z.object({
  form: z.string(),
  label: z.string(),
});
export type MatchedForm = z.infer<typeof MatchedForm>;

export const Attribution = z.object({
  name: z.string(),
  publisher: z.string(),
  dataset: z.string(),
  system: z.string().optional(),
  license: z.enum(["CC BY 4.0", "CC BY-SA 4.0"]),
  url: z.url(),
  retrievedAt: z.iso.date(),
  notice: z.string().optional(),
});
export type Attribution = z.infer<typeof Attribution>;

export const Entry = z.object({
  id: z.string(),
  headword: z.string(),
  homonym: z.number().int().positive(),
  language: z.string(),
  writings: z.array(Writing),
  readings: z.array(Reading),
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
