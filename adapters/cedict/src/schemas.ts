import { z } from "zod";

export const EntryRow = z.object({
  homonym: z.number().int().positive(),
  line: z.string(),
  rank: z.number().int().min(0).max(3),
});
export type EntryRow = z.infer<typeof EntryRow>;

export const MetaRow = z.object({ key: z.string(), value: z.string() });
