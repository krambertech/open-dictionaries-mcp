import { McpServer } from "@modelcontextprotocol/server";
import type { DictionaryEndpoint } from "./tool";

export const SERVER_VERSION = "0.2.0";

export function createDictionaryServer(endpoint: DictionaryEndpoint): McpServer {
  const server = new McpServer({ name: `${endpoint.slug}-dictionary`, version: SERVER_VERSION });

  for (const tool of endpoint.tools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        outputSchema: tool.output,
        annotations: { readOnlyHint: true, openWorldHint: true },
      },
      async (input) => {
        const answer = await tool.call(input);
        return {
          content: [{ type: "text", text: answer.text }],
          structuredContent: answer.structuredContent,
        };
      },
    );
  }

  return server;
}
