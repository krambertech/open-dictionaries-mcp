import { z } from "zod";

const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);

const Published = z.object({
  public: z.boolean().nullish(),
  wwUnif: z.boolean().nullish(),
  wwLite: z.boolean().nullish(),
});
export type Published = z.infer<typeof Published>;

export const WordRef = z.object({
  wordId: z.number().int(),
  wordValue: z.string(),
  homonymNr: z.number().int(),
  lang: z.string(),
});
export type WordRef = z.infer<typeof WordRef>;

export const FormSearch = z.array(WordRef);

export const WordSearch = z.object({ words: list(WordRef) });

const Classifier = z.object({ code: z.string(), value: z.string().nullish() });

const Text = Published.extend({ value: z.string(), lang: z.string().nullish() });
export type Text = z.infer<typeof Text>;

const SynonymWord = z.object({
  wordValue: z.string(),
  lang: z.string(),
  lexemePublic: z.boolean().nullish(),
});

const SynonymLangGroup = z.object({
  lang: z.string(),
  synonyms: list(z.object({ words: list(SynonymWord) })),
});

export const Lexeme = Published.extend({
  lexemeId: z.number().int(),
  levels: z.string().nullish(),
  datasetCode: z.string(),
  datasetName: z.string().nullish(),
  pos: list(Classifier),
  registers: list(Classifier),
  lexemeProficiencyLevelCode: z.string().nullish(),
  usages: list(Text),
  synonymLangGroups: list(SynonymLangGroup),
  meaning: z.object({ definitions: list(Text) }),
});
export type Lexeme = z.infer<typeof Lexeme>;

const ParadigmForm = z.object({
  value: z.string(),
  morphCode: z.string(),
  morphValue: z.string().nullish(),
});
export type ParadigmForm = z.infer<typeof ParadigmForm>;

export const WordDetails = z.object({
  word: WordRef.extend({ paradigms: list(z.object({ forms: list(ParadigmForm) })) }),
  lexemes: list(Lexeme),
});
export type WordDetails = z.infer<typeof WordDetails>;
