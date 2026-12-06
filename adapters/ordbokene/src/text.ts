import type { Node } from "./schemas";

export type Expansions = ReadonlyMap<string, string>;

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
};

const SUBSCRIPT: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
};

function mapCharacters(text: string, table: Record<string, string>): string {
  return [...text].map((character) => table[character] ?? character).join("");
}

export function homographNumeral(hgno: number): string {
  return ROMAN[hgno] ?? String(hgno);
}

function articleRef(item: Node): string {
  const [first] = item.lemmas;
  const target = typeof first === "string" ? { lemma: first, hgno: 0 } : first;
  const text = item.word_form ?? target?.lemma ?? "";
  const hgno = target?.hgno ?? 0;
  const order = item.word_form ? undefined : (item.definition_order ?? undefined);
  if (hgno > 0) {
    return `${text} (${homographNumeral(hgno)}${order === undefined ? "" : `, ${order}`})`;
  }
  return order === undefined ? text : `${text} (${order})`;
}

export function renderItem(item: string | Node, expansions: Expansions): string {
  if (typeof item === "string") return item;
  switch (item.kind) {
    case "usage":
      return item.items.length > 0
        ? expand({ ...item, content: item.text }, expansions)
        : (item.text ?? "");
    case "article_ref":
      return articleRef(item);
    case "pronunciation":
      return item.string ?? "";
    case "pronunciation_guide":
    case "quote_inset":
      return expand(item, expansions);
    case "superscript":
      return mapCharacters(item.text ?? "", SUPERSCRIPT);
    case "subscript":
      return mapCharacters(item.text ?? "", SUBSCRIPT);
    case "fraction":
      return `${item.numerator ?? ""}⁄${item.denominator ?? ""}`;
    default:
      return typeof item.id === "string" ? (expansions.get(item.id) ?? item.id) : "";
  }
}

export function expand(text: Node | null | undefined, expansions: Expansions): string {
  if (!text?.content) return "";
  let next = 0;
  const expanded = text.content.replaceAll("$", () => {
    const item = text.items[next++];
    return item === undefined ? "" : renderItem(item, expansions);
  });
  return expanded.replaceAll(/\s+/g, " ").trim();
}
