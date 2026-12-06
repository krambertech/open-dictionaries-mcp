import { type Attribution, type Level, Proficiency } from "@open-dictionaries/core";
import type {
  CollocationGroup,
  Form,
  LabelledWord,
  Paradigm,
  RelationGroup,
  Sense,
  SenseCollocations,
  TranslationGroup,
  Word,
  WordCollocations,
  WordForms,
  WordRelations,
} from "./answers";
import {
  formLabel,
  languageTag,
  morphLabelEnglish,
  morphLabelEstonian,
  partOfSpeech,
  register,
  relationGroupName,
} from "./labels";
import type {
  Lexeme,
  ParadigmDetails,
  Published,
  RelationMember,
  Synonym,
  Text,
  WordDetails,
  WordRef,
} from "./schemas";

export const SOURCE = {
  name: "Sõnaveeb",
  publisher: "Eesti Keele Instituut",
  system: "Ekilex",
  license: "CC BY 4.0",
} as const;

export const MORPHOLOGY_DATASET = "EKI eesti keele morfoloogiline andmebaas";
export const COLLOCATION_DATASET = "Eesti keele naabersõnade sõnastik 2019";
const DEFAULT_DATASET = "EKI ühendsõnastik";

const ESTONIAN = "est";
const SIMILAR_MEANING = "MEANING_REL";

export function isShown(item: Published, level: Level): boolean {
  if (item.public !== true) return false;
  return isFlaggedFor(item, level);
}

export function isFlaggedFor(item: Published, level: Level): boolean {
  return level === "learner" ? item.wwLite === true : item.wwUnif === true;
}

export function sonaveebUrl(headword: string): string {
  return `https://sonaveeb.ee/search/unif/dlall/dsall/${encodeURIComponent(headword)}`;
}

function attribution(headword: string, dataset: string, retrievedAt: string): Attribution {
  return { ...SOURCE, dataset, url: sonaveebUrl(headword), retrievedAt };
}

function withoutMarkup(text: string): string {
  return text.replace(/<[^>]*>/g, "");
}

function estonianTexts(texts: Text[], level: Level): string[] {
  return texts
    .filter((text) => text.lang === ESTONIAN && isShown(text, level))
    .map((text) => text.value);
}

function flaggedTexts(texts: Text[], level: Level): string[] {
  return texts.filter((text) => isFlaggedFor(text, level)).map((text) => text.value);
}

function registers(codes: readonly string[]) {
  return codes.map((code) => ({ code, name: register(code) }));
}

function isShownSynonym(synonym: Synonym, lang: string, level: Level) {
  return (word: Synonym["words"][number]) =>
    word.lexemePublic === true ||
    (lang === ESTONIAN && level === "full" && synonym.type === SIMILAR_MEANING);
}

function publishedWords(lexeme: Lexeme, level: Level): Map<string, LabelledWord[]> {
  const byLanguage = new Map<string, LabelledWord[]>();
  for (const group of lexeme.synonymLangGroups) {
    const words = byLanguage.get(group.lang) ?? [];
    for (const synonym of group.synonyms) {
      for (const word of synonym.words.filter(isShownSynonym(synonym, group.lang, level))) {
        if (words.some((seen) => seen.word === word.wordValue)) continue;
        words.push({ word: word.wordValue, registers: registers(word.lexemeRegisterCodes) });
      }
    }
    if (words.length > 0) byLanguage.set(group.lang, words);
  }
  return byLanguage;
}

function collocationCount(lexeme: Lexeme): number {
  if (!isShown(lexeme, "full")) return 0;
  return lexeme.primaryCollocations
    .flatMap((group) => group.relGroups)
    .reduce((count, group) => count + group.collocations.length, 0);
}

function toSense(lexeme: Lexeme, level: Level): Sense | undefined {
  const definitions = estonianTexts(lexeme.meaning.definitions, level);
  const examples = estonianTexts(lexeme.usages, level);
  if (definitions.length === 0 && examples.length === 0) return undefined;
  const words = publishedWords(lexeme, level);
  const translations: TranslationGroup[] = [...words]
    .filter(([lang]) => lang !== ESTONIAN)
    .map(([lang, translated]) => ({ language: languageTag(lang), words: translated }));
  const proficiency = Proficiency.safeParse(lexeme.lexemeProficiencyLevelCode);
  return {
    lexemeId: lexeme.lexemeId,
    number: lexeme.levels ?? String(lexeme.lexemeId),
    definitions,
    partsOfSpeech: lexeme.pos.map((pos) => ({
      code: pos.code,
      name: partOfSpeech(pos.code, pos.value),
    })),
    registers: lexeme.registers.map((item) => ({
      code: item.code,
      name: register(item.code, item.value),
    })),
    ...(proficiency.success ? { proficiency: proficiency.data } : {}),
    government: flaggedTexts(lexeme.governments, level),
    grammar: flaggedTexts(lexeme.grammars, level),
    latives: flaggedTexts(lexeme.latives, level),
    examples,
    synonyms: words.get(ESTONIAN) ?? [],
    translations,
    collocationCount: collocationCount(lexeme),
  };
}

function matchedForm(details: WordDetails, query: string): Word["matchedForm"] {
  const wanted = query.toLocaleLowerCase("et");
  if (wanted === details.word.wordValue.toLocaleLowerCase("et")) return undefined;
  for (const paradigm of details.word.paradigms) {
    const form = paradigm.forms.find(
      (candidate) => candidate.value.toLocaleLowerCase("et") === wanted,
    );
    if (form) {
      return {
        form: form.value,
        morphCode: form.morphCode,
        label: formLabel(form.morphCode, form.morphValue),
      };
    }
  }
  return undefined;
}

function shownLexemes(details: WordDetails, level: Level): Lexeme[] {
  return details.lexemes.filter((lexeme) => isShown(lexeme, level));
}

function datasetOf(lexemes: Lexeme[]): string {
  return lexemes[0]?.datasetName ?? DEFAULT_DATASET;
}

function wordRef(details: WordDetails) {
  return {
    wordId: details.word.wordId,
    headword: details.word.wordValue,
    homonym: details.word.homonymNr,
  };
}

export function toWord(
  details: WordDetails,
  query: string,
  level: Level,
  retrievedAt: string,
): Word | undefined {
  const lexemes = shownLexemes(details, level);
  const senses = lexemes.flatMap((lexeme) => toSense(lexeme, level) ?? []);
  if (senses.length === 0) return undefined;
  const form = matchedForm(details, query);
  const formsNote = level === "full" ? details.word.morphComment : undefined;
  const relations = toRelationGroups(details, level, senses);
  return {
    ...wordRef(details),
    ...(form ? { matchedForm: form } : {}),
    ...(formsNote ? { formsNote: withoutMarkup(formsNote) } : {}),
    senses,
    relatedWordCount: relations.reduce((count, group) => count + group.words.length, 0),
    source: attribution(details.word.wordValue, datasetOf(lexemes), retrievedAt),
  };
}

function posGroupName(code: string, value: string | null | undefined): string {
  return value?.split(", ").at(-1) ?? code;
}

function toCollocationGroups(lexeme: Lexeme): CollocationGroup[] {
  return lexeme.primaryCollocations.flatMap((posGroup) =>
    posGroup.relGroups
      .filter((relGroup) => relGroup.collocations.length > 0)
      .map((relGroup) => ({
        partOfSpeech: {
          code: posGroup.posGroupCode,
          name: posGroupName(posGroup.posGroupCode, posGroup.posGroupValue),
        },
        relation: relGroup.relGroupCode,
        collocations: relGroup.collocations.map((collocation) => collocation.wordValue),
        examples: relGroup.collocations.flatMap((collocation) =>
          collocation.usages.map((usage) => usage.value),
        ),
      })),
  );
}

export function toCollocations(
  details: WordDetails,
  retrievedAt: string,
): WordCollocations | undefined {
  const lexemes = shownLexemes(details, "full");
  const senses: SenseCollocations[] = lexemes.flatMap((lexeme) => {
    const groups = toCollocationGroups(lexeme);
    if (groups.length === 0) return [];
    const [definition] = estonianTexts(lexeme.meaning.definitions, "full");
    return [
      {
        number: lexeme.levels ?? String(lexeme.lexemeId),
        ...(definition ? { definition } : {}),
        groups,
      },
    ];
  });
  if (senses.length === 0) return undefined;
  return {
    ...wordRef(details),
    senses,
    source: attribution(details.word.wordValue, COLLOCATION_DATASET, retrievedAt),
  };
}

function relationOrder(details: WordDetails) {
  const relations = details.wordRelationDetails;
  if (!relations) return [];
  const level3 = relations.level3WordRelationGroups;
  return [
    ...relations.level1WordRelationGroups,
    ...level3.filter((group) => group.groupTypeCode !== "raw"),
    ...relations.level2WordRelationGroups,
    ...level3.filter((group) => group.groupTypeCode === "raw"),
  ];
}

function memberLanguage(member: RelationMember): string {
  return member.wordLang ?? ESTONIAN;
}

function toRelationGroups(details: WordDetails, level: Level, senses: Sense[]): RelationGroup[] {
  const synonyms = new Set(senses.flatMap((sense) => sense.synonyms.map((word) => word.word)));
  const groups: RelationGroup[] = [];
  for (const group of relationOrder(details)) {
    const members = group.members.filter((member) => isFlaggedFor(member, level));
    for (const [lang, inLanguage] of Map.groupBy(members, memberLanguage)) {
      const other = lang === ESTONIAN ? undefined : languageTag(lang);
      const similar = group.groupTypeCode === "raw" && other === undefined;
      const words = [
        ...new Set(
          inLanguage
            .map((member) => member.wordValue)
            .filter((word) => !(similar && synonyms.has(word))),
        ),
      ];
      if (words.length === 0) continue;
      groups.push({
        type: group.groupTypeCode,
        name: relationGroupName(group.groupTypeCode, other),
        ...(other ? { language: other } : {}),
        words,
      });
    }
  }
  return groups;
}

export function toRelations(
  details: WordDetails,
  level: Level,
  retrievedAt: string,
): WordRelations | undefined {
  const lexemes = shownLexemes(details, level);
  const senses = lexemes.flatMap((lexeme) => toSense(lexeme, level) ?? []);
  if (senses.length === 0) return undefined;
  const groups = toRelationGroups(details, level, senses);
  if (groups.length === 0) return undefined;
  return {
    ...wordRef(details),
    groups,
    source: attribution(details.word.wordValue, datasetOf(lexemes), retrievedAt),
  };
}

const UNDETERMINED_FORM = "??";

function toForm(form: ParadigmDetails[number]["paradigmForms"][number]): Form {
  const pronunciation = form.displayForm ?? undefined;
  return {
    morphCode: form.morphCode,
    label: morphLabelEnglish(form.morphCode),
    labelEstonian: morphLabelEstonian(form.morphCode),
    value: form.value,
    ...(pronunciation && pronunciation !== form.value ? { pronunciation } : {}),
    main: form.displayLevel === 1,
    variant: form.displayLevel === 3,
    groups: [form.morphGroup1, form.morphGroup2, form.morphGroup3].flatMap((group) => group ?? []),
  };
}

function toParadigm(paradigm: ParadigmDetails[number]): Paradigm | undefined {
  if (paradigm.secondary === true) return undefined;
  const forms = paradigm.paradigmForms
    .filter((form) => form.morphCode !== UNDETERMINED_FORM)
    .map(toForm);
  if (forms.length === 0) return undefined;
  return {
    ...(paradigm.inflectionType ? { inflectionType: paradigm.inflectionType } : {}),
    ...(paradigm.wordClass ? { wordClass: paradigm.wordClass } : {}),
    forms,
  };
}

export function toWordForms(
  word: WordRef,
  paradigms: ParadigmDetails,
  retrievedAt: string,
): WordForms | undefined {
  const shown = paradigms.flatMap((paradigm) => toParadigm(paradigm) ?? []);
  if (shown.length === 0) return undefined;
  return {
    wordId: word.wordId,
    headword: word.wordValue,
    homonym: word.homonymNr,
    paradigms: shown,
    source: attribution(word.wordValue, MORPHOLOGY_DATASET, retrievedAt),
  };
}
