import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  API_HOST: z.string().default("0.0.0.0"),
  API_PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().default("postgres://compiler:compiler@localhost:5432/compiler"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  QUEUE_NAME: z.string().default("submissions"),
  WORKER_CONCURRENCY: z.coerce.number().int().positive().default(2),
  MAX_SOURCE_BYTES: z.coerce.number().int().positive().default(64 * 1024),
  MAX_STDIN_BYTES: z.coerce.number().int().positive().default(64 * 1024),
  DEFAULT_TIME_LIMIT_MS: z.coerce.number().int().positive().default(2000),
  MAX_TIME_LIMIT_MS: z.coerce.number().int().positive().default(10000),
  DEFAULT_MEMORY_LIMIT_MB: z.coerce.number().int().positive().default(128),
  MAX_MEMORY_LIMIT_MB: z.coerce.number().int().positive().default(512),
  SYNC_WAIT_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_WINDOW: z.string().default("1 minute"),
  SANDBOX_NETWORK: z.string().default("none"),
  SANDBOX_PIDS_LIMIT: z.coerce.number().int().positive().default(64),
  SANDBOX_TMPFS_SIZE_MB: z.coerce.number().int().positive().default(64),
  SANDBOX_OUTPUT_LIMIT_BYTES: z.coerce.number().int().positive().default(64 * 1024),
  SANDBOX_WORKDIR: z.string().optional(),
  DOCKER_BIN: z.string().default("docker"),
  PYTHON_IMAGE: z.string().default("compiler-python:latest")
});

export const env = schema.parse(process.env);
