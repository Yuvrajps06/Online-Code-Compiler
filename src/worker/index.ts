import { Worker } from "bullmq";
import { env } from "../config/env.js";
import { getLanguage } from "../config/languages.js";
import { getSubmission, updateStatus, completeSubmission } from "../db/submissions.js";
import { createRedisConnection } from "../queue/connection.js";
import { runInDocker } from "../sandbox/dockerRunner.js";
import type { SubmissionJob } from "../types/submission.js";

const worker = new Worker<SubmissionJob>(
  env.QUEUE_NAME,
  async (job) => {
    const submission = await getSubmission(job.data.submissionId);
    if (!submission) return;

    const language = getLanguage(submission.language);
    if (!language) {
      await completeSubmission(
        submission.id,
        "error",
        { stdout: "", stderr: "unsupported language", exit_code: null, execution_time: null, memory_used: null },
        "unsupported language"
      );
      return;
    }

    await updateStatus(submission.id, "running");

    try {
      const output = await runInDocker({
        language,
        sourceCode: submission.source_code,
        stdin: submission.stdin,
        timeLimitMs: submission.time_limit_ms,
        memoryLimitMb: submission.memory_limit_mb
      });
      await completeSubmission(submission.id, output.status, output.result, output.errorMessage);
    } catch {
      await completeSubmission(
        submission.id,
        "error",
        { stdout: "", stderr: "sandbox execution failed", exit_code: null, execution_time: null, memory_used: null },
        "sandbox execution failed"
      );
    }
  },
  {
    connection: createRedisConnection(),
    concurrency: env.WORKER_CONCURRENCY
  }
);

worker.on("failed", async (job) => {
  if (job?.data.submissionId) {
    await completeSubmission(
      job.data.submissionId,
      "error",
      { stdout: "", stderr: "worker failed", exit_code: null, execution_time: null, memory_used: null },
      "worker failed"
    );
  }
});

console.log(`Worker listening on queue ${env.QUEUE_NAME} with concurrency ${env.WORKER_CONCURRENCY}`);
