import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import {
  type Card,
  createDictionaryServer,
  defineTool,
  type DictionaryEndpoint,
  renderCard,
  toolCatalog,
} from "../src";

const source = {
  name: "Sõnaveeb",
  publisher: "Eesti Keele Instituut",
  dataset: "EKI ühendsõnastik 2026",
  system: "Ekilex",
  license: "CC BY 4.0",
  url: "https://sonaveeb.ee/search/unif/dlall/dsall/maja",
  retrievedAt: "2026-12-06",
} as const;

const echo = defineTool({
  name: "echo_word",
  title: "Echo a word",
  description: "Use in tests.",
  input: z.object({ word: z.string().trim(), times: z.number().int().default(1) }),
  output: z.object({ words: z.array(z.string()) }),
  examples: [{ arguments: { word: "maja" }, description: "Repeats maja once." }],
  found: (answer) => answer.words.length > 0,
  run: async ({ word, times }) => ({ words: Array.from({ length: times }, () => word) }),
  render: (answer) => answer.words.join(" "),
});

const silent = defineTool({
  name: "count_letters",
  title: "Count letters",
  description: "Use in tests.",
  input: z.object({ word: z.string() }),
  output: z.object({ count: z.number() }),
  examples: [],
  found: () => true,
  run: async ({ word }) => ({ count: word.length }),
  render: (answer) => `${answer.count} letters`,
});

const endpoint: DictionaryEndpoint = {
  slug: "test",
  name: "Test Dictionary",
  languageName: "Estonian",
  tools: [echo, silent],
};

async function connect(): Promise<Client> {
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  await createDictionaryServer(endpoint).connect(serverSide);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(clientSide);
  return client;
}

describe("a dictionary's own tools", () => {
  test("are all listed as read-only tools, in the order the dictionary declares them", async () => {
    const { tools } = await (await connect()).listTools();

    expect(tools.map((tool) => [tool.name, tool.title, tool.annotations?.readOnlyHint])).toEqual([
      ["echo_word", "Echo a word", true],
      ["count_letters", "Count letters", true],
    ]);
  });

  test("answer with the dictionary's own text and structured content", async () => {
    const result = await (
      await connect()
    ).callTool({ name: "echo_word", arguments: { word: " maja ", times: 2 } });

    expect(result.structuredContent).toEqual({ words: ["maja", "maja"] });
    expect(result.content).toEqual([{ type: "text", text: "maja maja" }]);
  });

  test("restore a cached answer only when it still matches the output schema", () => {
    expect(echo.restore({ words: ["maja"] })).toEqual({
      structuredContent: { words: ["maja"] },
      text: "maja",
      found: true,
    });
    expect(echo.restore({ entries: [] })).toBeUndefined();
  });

  test("describe themselves for a documentation page from the same definition", () => {
    const catalog = toolCatalog(endpoint);

    expect(catalog.tools.map((tool) => tool.name)).toEqual(["echo_word", "count_letters"]);
    expect(catalog.tools[0]).toMatchObject({
      title: "Echo a word",
      examples: [{ arguments: { word: "maja" }, description: "Repeats maja once." }],
      inputSchema: { type: "object", required: ["word"] },
    });
  });
});

describe("card primitives", () => {
  test("render a composed card as Markdown text", () => {
    const card: Card = [
      { kind: "headword", text: "maja", homonym: 2, readings: [], labels: ["noun"] },
      { kind: "line", text: '"majas" is singular inessive of maja.' },
      {
        kind: "sense",
        number: "1",
        definitions: ["hoone inimestele elamiseks"],
        details: [
          { kind: "tags", label: "Synonyms", tags: [{ text: "ehitus", labels: ["harv"] }] },
          { kind: "examples", label: "Examples", examples: [{ text: "Palkmaja." }] },
        ],
      },
      {
        kind: "forms",
        columns: ["singular", "plural"],
        rows: [
          {
            label: "partitive",
            cells: [
              [{ text: "maja" }],
              [{ text: "maju" }, { text: "majasid", pronunciation: "maja[sid" }],
            ],
          },
        ],
      },
      { kind: "source", source },
    ];

    expect(renderCard(card)).toBe(
      [
        "## maja (homonym 2)\n\nnoun",
        '"majas" is singular inessive of maja.',
        "1. hoone inimestele elamiseks\n   Synonyms: ehitus (harv)\n   Examples: Palkmaja.",
        "| | singular | plural |\n|---|---|---|\n| partitive | maja | maju ~ majasid [maja[sid] |",
        "Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. https://sonaveeb.ee/search/unif/dlall/dsall/maja (retrieved 2026-12-06)",
      ].join("\n\n"),
    );
  });
});
