import { z } from "zod";

export interface ToolExample {
  readonly arguments: Record<string, unknown>;
  readonly description: string;
}

export interface ToolSpec<Input extends z.ZodObject, Output extends z.ZodObject> {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly input: Input;
  readonly output: Output;
  readonly examples: readonly { arguments: z.input<Input>; description: string }[];
  found(answer: z.output<Output>): boolean;
  run(input: z.output<Input>): Promise<z.output<Output>>;
  render(answer: z.output<Output>): string;
}

export interface ToolAnswer {
  readonly structuredContent: Record<string, unknown>;
  readonly text: string;
  readonly found: boolean;
}

export interface DictionaryTool {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly input: z.ZodObject;
  readonly output: z.ZodObject;
  readonly examples: readonly ToolExample[];
  call(input: unknown): Promise<ToolAnswer>;
  restore(cached: unknown): ToolAnswer | undefined;
}

export interface DictionaryEndpoint {
  readonly slug: string;
  readonly name: string;
  readonly languageName: string;
  readonly tools: readonly DictionaryTool[];
}

export function defineTool<Input extends z.ZodObject, Output extends z.ZodObject>(
  spec: ToolSpec<Input, Output>,
): DictionaryTool {
  const answer = (value: z.output<Output>): ToolAnswer => ({
    structuredContent: value,
    text: spec.render(value),
    found: spec.found(value),
  });
  return {
    name: spec.name,
    title: spec.title,
    description: spec.description,
    input: spec.input,
    output: spec.output,
    examples: spec.examples,
    call: async (input) => answer(await spec.run(spec.input.parse(input))),
    restore: (cached) => {
      const parsed = spec.output.safeParse(cached);
      return parsed.success ? answer(parsed.data) : undefined;
    },
  };
}

export function mapTools(
  endpoint: DictionaryEndpoint,
  wrap: (tool: DictionaryTool) => DictionaryTool,
): DictionaryEndpoint {
  return { ...endpoint, tools: endpoint.tools.map(wrap) };
}

export interface ToolCatalogEntry {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  examples: ToolExample[];
}

export interface ToolCatalog {
  slug: string;
  name: string;
  languageName: string;
  tools: ToolCatalogEntry[];
}

export function toolCatalog(endpoint: DictionaryEndpoint): ToolCatalog {
  return {
    slug: endpoint.slug,
    name: endpoint.name,
    languageName: endpoint.languageName,
    tools: endpoint.tools.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      inputSchema: z.toJSONSchema(tool.input, { io: "input" }),
      examples: [...tool.examples],
    })),
  };
}
