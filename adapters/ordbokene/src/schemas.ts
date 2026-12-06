import { z } from "zod";

const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);

const RefLemma = z.object({
  lemma: z.string(),
  hgno: z.number().int().nullish(),
});

const Count = z.union([z.string(), z.number()]);

const SOURCE_KIND_KEY = "type_";

function renameKinds(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(renameKinds);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, field]) => [
      key === SOURCE_KIND_KEY ? "kind" : key,
      renameKinds(field),
    ]),
  );
}

export const Node = z.object({
  kind: z.string().nullish(),
  content: z.string().nullish().catch(null),
  text: z.string().nullish(),
  id: z.union([z.string(), z.number()]).nullish(),
  string: z.string().nullish(),
  word_form: z.string().nullish(),
  definition_order: z.number().int().nullish(),
  numerator: Count.nullish(),
  denominator: Count.nullish(),
  sub_definition: z.boolean().nullish(),
  lemmas: list(z.union([z.string(), RefLemma])),
  get items() {
    return list(z.union([z.string(), Node]));
  },
  get elements() {
    return list(Node);
  },
  get quote() {
    return Node.nullish();
  },
  get explanation() {
    return Node.nullish();
  },
  get intro() {
    return Node.nullish();
  },
});
export type Node = z.infer<typeof Node>;

const Inflection = z.object({
  tags: list(z.string()),
  word_form: z.string().nullish(),
});

const Paradigm = z.object({
  tags: list(z.string()),
  inflection: list(Inflection),
  to: z.string().nullish(),
});
export type Paradigm = z.infer<typeof Paradigm>;

const Lemma = z.object({
  lemma: z.string(),
  hgno: z.number().int().nullish(),
  paradigm_info: list(Paradigm),
});
export type Lemma = z.infer<typeof Lemma>;

export const Article = z.preprocess(
  renameKinds,
  z.object({
    article_id: z.number().int(),
    lemmas: list(Lemma),
    body: z.object({ definitions: list(Node) }),
  }),
);
export type Article = z.infer<typeof Article>;

export const ArticleSearch = z.object({
  articles: z.record(z.string(), list(z.number().int())),
});

export const Concepts = z.object({
  concepts: z.record(z.string(), z.object({ expansion: z.string().nullish() })),
});
export type Concepts = z.infer<typeof Concepts>;
