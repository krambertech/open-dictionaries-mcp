export class Html {
  constructor(readonly value: string) {}

  toString(): string {
    return this.value;
  }
}

type Interpolation = Html | string | number | false | null | undefined | Interpolation[];

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ESCAPES[character] ?? character);
}

function render(value: Interpolation): string {
  if (value === false || value === null || value === undefined) return "";
  if (value instanceof Html) return value.value;
  if (Array.isArray(value)) return value.map(render).join("");
  return escapeHtml(String(value));
}

export function html(strings: TemplateStringsArray, ...values: Interpolation[]): Html {
  return new Html(
    strings.reduce((out, part, index) => out + part + render(values[index]), "").trim(),
  );
}

export function trusted(markup: string): Html {
  return new Html(markup);
}

export function jsonLd(data: unknown): Html {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return trusted(`<script type="application/ld+json">${json}</script>`);
}
