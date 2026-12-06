import { getCollection } from "astro:content";

export interface DocsLink {
  href: string;
  label: string;
  order: number;
}

export const CONNECT_PAGE = {
  href: "/docs/connect",
  label: "Connect an assistant",
  order: 2,
  title: "Connect a dictionary to your assistant",
  description:
    "Steps to add an Open Dictionaries MCP server to Claude, ChatGPT, Claude Code, VS Code, Grok, Codex, Gemini CLI, Zed, goose, LM Studio, Vibe, Perplexity and Devin Desktop.",
};

export function docsHref(id: string): string {
  return id === "index" ? "/docs" : `/docs/${id}`;
}

export async function docsLinks(): Promise<DocsLink[]> {
  const entries = await getCollection("docs");
  const links = entries.map((entry) => ({
    href: docsHref(entry.id),
    label: entry.data.nav,
    order: entry.data.order,
  }));
  return [...links, CONNECT_PAGE].toSorted((a, b) => a.order - b.order);
}
