import { z } from "zod";
import { env } from "../config/env.js";
import { getLanguage, supportedLanguages } from "../config/languages.js";

function byteLength(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

export const submitSchema = z.object({
  language: z.string().refine((language) => Boolean(getLanguage(language)), {
    message: `language must be one of: ${supportedLanguages().join(", ")}`
  }),
  source_code: z.string().min(1).refine((value) => byteLength(value) <= env.MAX_SOURCE_BYTES, {
    message: `source_code must be at most ${env.MAX_SOURCE_BYTES} bytes`
  }),
  stdin: z.string().default("").refine((value) => byteLength(value) <= env.MAX_STDIN_BYTES, {
    message: `stdin must be at most ${env.MAX_STDIN_BYTES} bytes`
  }),
  time_limit: z.coerce.number().int().positive().max(env.MAX_TIME_LIMIT_MS).optional(),
  memory_limit: z.coerce.number().int().positive().max(env.MAX_MEMORY_LIMIT_MB).optional()
});

export type SubmitInput = z.infer<typeof submitSchema>;

export const waitQuerySchema = z.object({
  wait: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((value) => value === true || value === "true")
});
