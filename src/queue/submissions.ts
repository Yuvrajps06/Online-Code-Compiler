import { Queue, QueueEvents } from "bullmq";
import { env } from "../config/env.js";
import { createRedisConnection } from "./connection.js";
import type { SubmissionJob } from "../types/submission.js";

export const submissionQueue = new Queue<SubmissionJob>(env.QUEUE_NAME, {
  connection: createRedisConnection(),
  defaultJobOptions: {
    attempts: 1,
    removeOnComplete: { age: 3600, count: 1000 },
    removeOnFail: { age: 3600, count: 1000 }
  }
});

export const submissionQueueEvents = new QueueEvents(env.QUEUE_NAME, {
  connection: createRedisConnection()
});

export async function enqueueSubmission(submissionId: string): Promise<void> {
  await submissionQueue.add("run-submission", { submissionId }, { jobId: submissionId });
}

export async function waitForSubmissionJob(submissionId: string, timeoutMs: number): Promise<void> {
  const job = await submissionQueue.getJob(submissionId);
  if (!job) return;
  await job.waitUntilFinished(submissionQueueEvents, timeoutMs);
}
