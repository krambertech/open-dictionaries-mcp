import type { Entry, Example, Sense } from "@open-dictionaries/core";
import { formLabel, partOfSpeech } from "./labels";
import type { Article, Node } from "./schemas";
import { expand, type Expansions, referencedLemma } from "./text";

export type DictionaryCode = "bm" | "nn";

export const DICTIONARIES = {
  bm: {
    slug: "bokmalsordboka",
    name: "Bokmålsordboka",
    languageName: "Norwegian Bokmål",
    language: "nb",
    siteLocale: "nob",
    collator: "nb",
  },
  nn: {
    slug: "nynorskordboka",
    name: "Nynorskordboka",
    languageName: "Norwegian Nynorsk",
    language: "nn",
    siteLocale: "nno",
    collator: "nn",
  },
} as const satisfies Record<DictionaryCode, object>;

export const SOURCE = {
  name: "ordbøkene.no",
  publisher: "Universitetet i Bergen og Språkrådet",
  license: "CC BY 4.0",
} as const;

export function ordbokeneUrl(dictionary: DictionaryCode, articleId: number): string {
  return `https://ordbokene.no/${DICTIONARIES[dictionary].siteLocale}/${dictionary}/${articleId}`;
}

interface Content {
  definitions: string[];
  examples: Example[];
  notes: string[];
}

function ownContent(definition: Node, expansions: Expansions): Content {
  const definitions: string[] = [];
  const examples: Example[] = [];
  const notes: string[] = [];
  for (const element of definition.elements) {
    if (element.kind === "explanation") {
      definitions.push(expand(element, expansions));
    } else if (element.kind === "example") {
      const quote = expand(element.quote, expansions);
      const meaning = expand(element.explanation, expansions);
      examples.push({ text: meaning ? `${quote} – ${meaning}` : quote, translations: [] });
    } else if (element.kind === "compound_list") {
      const words = element.elements.map(referencedLemma);
      notes.push([expand(element.intro, expansions), words.join(", ")].join(" ").trim());
    }
  }
  return {
    definitions: definitions.filter(Boolean),
    examples: examples.filter((example) => example.text.length > 0),
    notes: notes.filter(Boolean),
  };
}

function isEmpty(content: Content): boolean {
  return content.definitions.length + content.examples.length + content.notes.length === 0;
}

function shownSubdefinitions(definition: Node): Node[] {
  return definition.elements.filter(
    (element) =>
      element.kind === "definition" &&
      element.elements.some((child) => child.kind !== "sub_article"),
  );
}

function toSense(number: string, content: Content, labels: string[]): Sense {
  return {
    number,
    definitions: content.definitions,
    partOfSpeech: labels,
    register: [],
    domains: [],
    notes: content.notes,
    examples: content.examples,
    synonyms: [],
    translations: [],
  };
}

function senseTree(
  definition: Node,
  number: string,
  labels: string[],
  expansions: Expansions,
): Sense[] {
  const content = ownContent(definition, expansions);
  const own = isEmpty(content) ? [] : [toSense(number, content, labels)];
  const children = shownSubdefinitions(definition).flatMap((child, index) =>
    senseTree(child, `${number}.${index + 1}`, labels, expansions),
  );
  return [...own, ...children];
}

function topLevelSenses(top: Node, labels: string[], expansions: Expansions): Sense[] {
  const content = ownContent(top, expansions);
  const children = shownSubdefinitions(top);
  if (children.length === 0) return isEmpty(content) ? [] : [toSense("1", content, labels)];
  const numbered = top.elements[0]?.kind === "definition" || children[0]?.sub_definition !== true;
  if (!numbered) return senseTree(top, "1", labels, expansions);
  const senses = children.flatMap((child, index) =>
    senseTree(child, String(index + 1), labels, expansions),
  );
  const [first, ...rest] = senses;
  if (first === undefined || isEmpty(content)) return senses;
  const general = [...content.definitions, ...content.notes];
  return [
    {
      ...first,
      notes: [...general, ...first.notes],
      examples: [...content.examples, ...first.examples],
    },
    ...rest,
  ];
}

export function sameWord(dictionary: DictionaryCode, a: string, b: string): boolean {
  const locale = DICTIONARIES[dictionary].collator;
  return a.toLocaleLowerCase(locale) === b.toLocaleLowerCase(locale);
}

export function matchingLemma(article: Article, dictionary: DictionaryCode, query: string) {
  return article.lemmas.find((lemma) => sameWord(dictionary, lemma.lemma, query));
}

function isHeadwordMatch(article: Article, dictionary: DictionaryCode, query: string) {
  return matchingLemma(article, dictionary, query) !== undefined;
}

function matchedForm(
  article: Article,
  dictionary: DictionaryCode,
  query: string,
): Entry["matchedForm"] {
  if (isHeadwordMatch(article, dictionary, query)) return undefined;
  for (const lemma of article.lemmas) {
    for (const paradigm of lemma.paradigm_info.filter((candidate) => !candidate.to)) {
      const form = paradigm.inflection.find(
        (inflection) =>
          inflection.word_form !== null &&
          inflection.word_form !== undefined &&
          sameWord(dictionary, inflection.word_form, query),
      );
      if (form?.word_form) {
        return { form: form.word_form, label: formLabel(form.tags) || "a form" };
      }
    }
  }
  return undefined;
}

export function toEntry(
  article: Article,
  dictionary: DictionaryCode,
  query: string,
  expansions: Expansions,
  retrievedAt: string,
): Entry | undefined {
  const labels = partOfSpeech(article.lemmas);
  const senses = article.body.definitions.flatMap((top) => topLevelSenses(top, labels, expansions));
  const [first] = article.lemmas;
  if (first === undefined || senses.length === 0) return undefined;
  const form = matchedForm(article, dictionary, query);
  const { name, language } = DICTIONARIES[dictionary];
  return {
    id: `ordbokene:${dictionary}:${article.article_id}`,
    headword: first.lemma,
    homonym: Math.max(first.hgno ?? 0, 1),
    language,
    writings:
      article.lemmas.length > 1
        ? article.lemmas.map((lemma) => ({
            text: lemma.lemma,
            labels: [],
            common: false,
            priority: [],
          }))
        : [],
    readings: [],
    senses,
    ...(form ? { matchedForm: form } : {}),
    source: {
      ...SOURCE,
      dataset: name,
      url: ordbokeneUrl(dictionary, article.article_id),
      retrievedAt,
    },
  };
}
