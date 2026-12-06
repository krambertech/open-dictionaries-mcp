import { z } from "zod";
import { Attribution } from "./entry";
import { renderSource } from "./render";

export const Tag = z.object({ text: z.string(), labels: z.array(z.string()) });
export type Tag = z.infer<typeof Tag>;

export const HeadwordBlock = z.object({
  kind: z.literal("headword"),
  text: z.string(),
  homonym: z.number().int().positive().optional(),
  readings: z.array(z.string()),
  labels: z.array(z.string()),
});

export const LineBlock = z.object({ kind: z.literal("line"), text: z.string() });

export const TagListBlock = z.object({
  kind: z.literal("tags"),
  label: z.string(),
  tags: z.array(Tag),
});

export const ExampleBlock = z.object({
  kind: z.literal("examples"),
  label: z.string(),
  examples: z.array(z.object({ text: z.string(), translation: z.string().optional() })),
});

export const FormCell = z.object({
  text: z.string(),
  pronunciation: z.string().optional(),
  audio: z.url().optional(),
});
export type FormCell = z.infer<typeof FormCell>;

export const FormsTableBlock = z.object({
  kind: z.literal("forms"),
  caption: z.string().optional(),
  columns: z.array(z.string()),
  rows: z.array(z.object({ label: z.string(), cells: z.array(z.array(FormCell)) })),
});

const SenseDetail = z.discriminatedUnion("kind", [LineBlock, TagListBlock, ExampleBlock]);

export const SenseBlock = z.object({
  kind: z.literal("sense"),
  number: z.string(),
  definitions: z.array(z.string()),
  details: z.array(SenseDetail),
});

export const SourceBlock = z.object({ kind: z.literal("source"), source: Attribution });

export const CardBlock = z.discriminatedUnion("kind", [
  HeadwordBlock,
  LineBlock,
  TagListBlock,
  ExampleBlock,
  FormsTableBlock,
  SenseBlock,
  SourceBlock,
]);
export type CardBlock = z.infer<typeof CardBlock>;

export const Card = z.array(CardBlock);
export type Card = z.infer<typeof Card>;

function withLabels(text: string, labels: readonly string[]): string {
  return labels.length > 0 ? `${text} (${labels.join(", ")})` : text;
}

function renderTags(block: z.infer<typeof TagListBlock>): string {
  return `${block.label}: ${block.tags.map((tag) => withLabels(tag.text, tag.labels)).join(", ")}`;
}

function renderExample(example: z.infer<typeof ExampleBlock>["examples"][number]): string {
  return example.translation === undefined
    ? example.text
    : `${example.text} (${example.translation})`;
}

function renderExamples(block: z.infer<typeof ExampleBlock>): string {
  return `${block.label}: ${block.examples.map(renderExample).join(" | ")}`;
}

function renderCell(cell: FormCell): string {
  return cell.pronunciation === undefined || cell.pronunciation === cell.text
    ? cell.text
    : `${cell.text} [${cell.pronunciation}]`;
}

function renderFormsTable(block: z.infer<typeof FormsTableBlock>): string {
  const header = `| | ${block.columns.join(" | ")} |`;
  const rule = `|---|${block.columns.map(() => "---|").join("")}`;
  const rows = block.rows.map(
    (row) =>
      `| ${row.label} | ${row.cells.map((cell) => cell.map(renderCell).join(" ~ ") || "–").join(" | ")} |`,
  );
  const table = [header, rule, ...rows].join("\n");
  return block.caption === undefined ? table : `${block.caption}\n\n${table}`;
}

function renderDetail(detail: z.infer<typeof SenseDetail>): string {
  if (detail.kind === "tags") return renderTags(detail);
  if (detail.kind === "examples") return renderExamples(detail);
  return detail.text;
}

function renderBlock(block: CardBlock): string {
  switch (block.kind) {
    case "headword": {
      const homonym = block.homonym === undefined ? "" : ` (homonym ${block.homonym})`;
      const extra = [...block.readings, ...block.labels];
      return extra.length > 0
        ? `## ${block.text}${homonym}\n\n${extra.join(", ")}`
        : `## ${block.text}${homonym}`;
    }
    case "line":
      return block.text;
    case "tags":
      return renderTags(block);
    case "examples":
      return renderExamples(block);
    case "forms":
      return renderFormsTable(block);
    case "sense":
      return [
        `${block.number}. ${block.definitions.join(" / ") || "(no definition)"}`,
        ...block.details.map((detail) => `   ${renderDetail(detail)}`),
      ].join("\n");
    case "source":
      return renderSource(block.source);
  }
}

export function renderCard(card: Card): string {
  return card.map(renderBlock).join("\n\n");
}
