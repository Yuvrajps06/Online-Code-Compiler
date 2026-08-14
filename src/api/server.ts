import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { nanoid } from "nanoid";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { createSubmission, getSubmission } from "../db/submissions.js";
import { enqueueSubmission, waitForSubmissionJob } from "../queue/submissions.js";
import { serializeSubmission } from "./serialize.js";
import { submitSchema, waitQuerySchema } from "./validation.js";

export function buildServer() {
  const app = Fastify({
    logger: env.NODE_ENV !== "test"
  });

  app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW
  });

  app.get("/health", async () => ({ ok: true }));

  app.post("/submit", async (request, reply) => {
    const query = waitQuerySchema.parse(request.query);
    const input = submitSchema.parse(request.body);
    const id = nanoid(16);
    const timeLimitMs = input.time_limit ?? env.DEFAULT_TIME_LIMIT_MS;
    const memoryLimitMb = input.memory_limit ?? env.DEFAULT_MEMORY_LIMIT_MB;

    const submission = await createSubmission({
      id,
      language: input.language,
      sourceCode: input.source_code,
      stdin: input.stdin,
      timeLimitMs,
      memoryLimitMb
    });

    await enqueueSubmission(id);

    if (!query.wait) {
      return reply.code(202).send({
        submission_id: submission.id,
        status: submission.status
      });
    }

    try {
      await waitForSubmissionJob(id, env.SYNC_WAIT_TIMEOUT_MS);
    } catch {
      // A bounded wait can time out; polling remains the source of truth.
    }

    const latest = await getSubmission(id);
    return reply.code(latest?.status === "completed" ? 200 : 202).send(latest ? serializeSubmission(latest) : { submission_id: id, status: "queued" });
  });

  app.get("/status/:submissionId", async (request, reply) => {
    const params = request.params as { submissionId: string };
    const submission = await getSubmission(params.submissionId);
    if (!submission) {
      return reply.code(404).send({ error: "submission not found" });
    }
    return serializeSubmission(submission);
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({ error: "invalid request", details: error.issues });
    }
    app.log.error(error);
    return reply.code(500).send({ error: "internal server error" });
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = buildServer();
  await app.listen({ host: env.API_HOST, port: env.API_PORT });
}
