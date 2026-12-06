import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Dictionary } from "./dictionary";
import { Level, LookupResult } from "./entry";
import { renderLookup } from "./render";

export const SERVER_VERSION = "0.1.0";

export interface ServerIcon {
  src: string;
  mimeType: string;
  sizes: string[];
}

export interface ServerListing {
  title?: string;
  websiteUrl?: string;
  icons?: ServerIcon[];
}

export function createDictionaryServer(
  dictionary: Dictionary,
  listing: ServerListing = {},
): McpServer {
  const server = new McpServer({
    name: `${dictionary.slug}-dictionary`,
    version: SERVER_VERSION,
    ...listing,
  });

  server.registerTool(
    "lookup_word",
    {
      title: `Look up a ${dictionary.languageName} word in ${dictionary.name}`,
      description: dictionary.matchesInflectedForms
        ? `Use when the user asks what a ${dictionary.languageName} word means, gives an inflected form and wants its base word, or needs examples, synonyms or translations. Accepts any form of the word. Set level to "learner" for the simpler senses and examples written for language learners.`
        : `Use when the user asks what a ${dictionary.languageName} word means, how it is written or read, or needs its senses. Pass the dictionary form of the word: inflected forms are not matched.`,
      inputSchema: z.object({
        query: z.string().trim().min(1).max(100),
        level: Level.default("full"),
      }),
      outputSchema: LookupResult,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, level }) => {
      const result = { query, level, entries: await dictionary.lookup(query, level) };
      return {
        content: [{ type: "text", text: renderLookup(dictionary, result) }],
        structuredContent: result,
      };
    },
  );

  return server;
}
