import { z } from "zod";

export const exportStatusSchema = z.enum(["exported", "empty"]);

export const exportResultSchema = z.object({
  status: exportStatusSchema,
  manifestId: z.string().uuid(),
  runId: z.string().uuid(),
  recordCount: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  path: z.string().min(1),
});

export type ExportResult = z.infer<typeof exportResultSchema>;
