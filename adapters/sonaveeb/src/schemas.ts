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
  wordPublic: z.boolean().nullish(),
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
  lexemeRegisterCodes: list(z.string()),
});
export type SynonymWord = z.infer<typeof SynonymWord>;

const Synonym = z.object({
  type: z.string().nullish(),
  words: list(SynonymWord),
});
export type Synonym = z.infer<typeof Synonym>;

const SynonymLangGroup = z.object({
  lang: z.string(),
  synonyms: list(Synonym),
});

const CollocationMember = z.object({
  memberWordValue: z.string(),
  memberFormValue: z.string().nullish(),
  conjunctValue: z.string().nullish(),
});

const Collocation = z.object({
  wordValue: z.string(),
  members: list(CollocationMember),
  usages: list(z.object({ value: z.string() })),
});
export type Collocation = z.infer<typeof Collocation>;

const CollocationRelGroup = z.object({
  relGroupCode: z.string(),
  collocations: list(Collocation),
});

const CollocationPosGroup = z.object({
  posGroupCode: z.string(),
  posGroupValue: z.string().nullish(),
  relGroups: list(CollocationRelGroup),
});
export type CollocationPosGroup = z.infer<typeof CollocationPosGroup>;

export const Lexeme = Published.extend({
  lexemeId: z.number().int(),
  levels: z.string().nullish(),
  datasetCode: z.string(),
  datasetName: z.string().nullish(),
  pos: list(Classifier),
  registers: list(Classifier),
  lexemeProficiencyLevelCode: z.string().nullish(),
  governments: list(Text),
  grammars: list(Text),
  latives: list(Text),
  usages: list(Text),
  synonymLangGroups: list(SynonymLangGroup),
  primaryCollocations: list(CollocationPosGroup),
  meaning: z.object({ definitions: list(Text) }),
});
export type Lexeme = z.infer<typeof Lexeme>;

const ParadigmForm = z.object({
  value: z.string(),
  morphCode: z.string(),
  morphValue: z.string().nullish(),
});
export type ParadigmForm = z.infer<typeof ParadigmForm>;

const RelationMember = Published.extend({
  wordId: z.number().int(),
  wordValue: z.string(),
  wordLang: z.string().nullish(),
  wordHomonymNr: z.number().int().nullish(),
  relTypeCode: z.string().nullish(),
});
export type RelationMember = z.infer<typeof RelationMember>;

const RelationGroup = z.object({
  groupTypeCode: z.string(),
  members: list(RelationMember),
});

export const WordDetails = z.object({
  word: WordRef.extend({
    morphComment: z.string().nullish(),
    paradigms: list(z.object({ forms: list(ParadigmForm) })),
  }),
  lexemes: list(Lexeme),
  wordRelationDetails: z
    .object({
      level1WordRelationGroups: list(RelationGroup),
      level2WordRelationGroups: list(RelationGroup),
      level3WordRelationGroups: list(RelationGroup),
    })
    .nullish(),
});
export type WordDetails = z.infer<typeof WordDetails>;

const ParadigmDetailForm = z.object({
  value: z.string(),
  morphCode: z.string(),
  displayForm: z.string().nullish(),
  displayLevel: z.number().int().nullish(),
  morphGroup1: z.string().nullish(),
  morphGroup2: z.string().nullish(),
  morphGroup3: z.string().nullish(),
});
export type ParadigmDetailForm = z.infer<typeof ParadigmDetailForm>;

export const ParadigmDetails = z.array(
  z.object({
    inflectionType: z.string().nullish(),
    wordClass: z.string().nullish(),
    secondary: z.boolean().nullish(),
    paradigmForms: list(ParadigmDetailForm),
  }),
);
export type ParadigmDetails = z.infer<typeof ParadigmDetails>;
