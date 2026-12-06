import { parseArgs } from "node:util";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string", default: "http://localhost:8787/sonaveeb/mcp" },
    tool: { type: "string", default: "lookup_word" },
    level: { type: "string", default: "full" },
    json: { type: "boolean", default: false },
    kanji: { type: "boolean", default: false },
  },
});

const query = positionals.join(" ");
if (!query) {
  console.error(
    "Usage: pnpm try <word> [--tool <name>] [--level learner] [--url <endpoint>] [--json] [--kanji]",
  );
  console.error("Start the Worker first with `pnpm dev`, or pass --url for a deployed endpoint.");
  process.exit(1);
}

const client = new Client({ name: "open-dictionaries-try", version: "0.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(values.url)));

const name = values.kanji ? "lookup_kanji" : values.tool;
const { tools } = await client.listTools();
const tool = tools.find((candidate) => candidate.name === name);
if (!tool) {
  console.error(
    `${values.url} has no tool ${name}. It has: ${tools.map((t) => t.name).join(", ")}`,
  );
  await client.close();
  process.exit(1);
}

const properties = tool.inputSchema.properties ?? {};
const args = values.kanji
  ? { characters: query }
  : { query, ...("level" in properties ? { level: values.level } : {}) };
const result = await client.callTool({ name, arguments: args });
await client.close();

if (values.json) console.log(JSON.stringify(result.structuredContent, null, 2));
else for (const item of result.content) if (item.type === "text") console.log(item.text);
process.exitCode = result.isError ? 1 : 0;
