import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { buildSql } from "@open-dictionaries/jmdict";
import { describe, expect, test } from "vitest";
import { handle, JMDICT_ROUTE, SONAVEEB_ROUTE } from "../src/app";

const ORIGIN = "http://localhost:8787";
function fixtureD1(): D1Database {
  const xml = readFileSync(
    join(import.meta.dirname, "../../../adapters/jmdict/fixtures/JMdict_e.xml"),
    "utf8",
  );
  const database = new DatabaseSync(":memory:");
  const { load, swap } = buildSql(xml.split("\n"));
  for (const statement of [...load, ...swap]) database.exec(statement);
  const prepare = (sql: string) => ({
    bind: (...params: string[]) => ({
      all: async () => ({ results: database.prepare(sql).all(...params) }),
    }),
  });
  return { prepare } as unknown as D1Database;
}

const env = { EKILEX_API_KEY: "test-key", JMDICT: fixtureD1() };
const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
  props: {},
} as unknown as ExecutionContext;

const ekilex = async (input: string) => {
  const path = decodeURIComponent(new URL(input).pathname);
  if (path === "/api/form/search/tere") return Response.json([]);
  if (path === "/api/word/search/tere/eki") return Response.json({ totalCount: 0, words: [] });
  return new Response("unexpected", { status: 500 });
};

function asCloudflareRequest(input: string | URL | Request, init?: RequestInit): Request {
  const request = new Request(input, init);
  request.headers.set("host", new URL(request.url).host);
  return request;
}

const worker = (input: string | URL | Request, init?: RequestInit) =>
  handle(asCloudflareRequest(input, init), env, ctx, ekilex);

describe("worker", () => {
  test("answers health checks", async () => {
    const response = await worker(`${ORIGIN}/health`);
    expect(await response.json()).toEqual({ ok: true });
  });

  test("shows both endpoints and the EDRDG acknowledgement on the landing page", async () => {
    const text = await (await worker(`${ORIGIN}/`)).text();
    expect(text).toContain(`${ORIGIN}${SONAVEEB_ROUTE}`);
    expect(text).toContain(`${ORIGIN}${JMDICT_ROUTE}`);
    expect(text).toContain("https://www.edrdg.org/edrdg/licence.html");
  });

  test("returns 404 for unknown paths", async () => {
    expect((await worker(`${ORIGIN}/nope`)).status).toBe(404);
  });

  test("serves the Sõnaveeb MCP server over streamable HTTP", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${SONAVEEB_ROUTE}`), { fetch: worker }),
    );

    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);

    const result = await client.callTool({ name: "lookup_word", arguments: { query: "tere" } });
    expect(result.content).toEqual([
      { type: "text", text: 'Sõnaveeb has no Estonian entry for "tere".' },
    ]);
    await client.close();
  });

  test("serves the JMdict MCP server over streamable HTTP", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${JMDICT_ROUTE}`), { fetch: worker }),
    );

    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);

    const result = await client.callTool({ name: "lookup_word", arguments: { query: "食べる" } });
    const [content] = result.content as [{ type: string; text: string }];
    expect(content.text).toContain("## 食べる");
    expect(content.text).toContain("Readings: たべる (common)");
    expect(content.text).toContain("Source: JMdict_e 2026-12-05");
    await client.close();
  });
});
