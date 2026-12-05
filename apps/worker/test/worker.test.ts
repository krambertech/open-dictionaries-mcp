import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "vitest";
import { handle, SONAVEEB_ROUTE } from "../src/app";

const ORIGIN = "http://localhost:8787";
const env = { EKILEX_API_KEY: "test-key" };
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

  test("shows the Sõnaveeb endpoint on the landing page", async () => {
    const response = await worker(`${ORIGIN}/`);
    expect(await response.text()).toContain(`${ORIGIN}${SONAVEEB_ROUTE}`);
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
});
