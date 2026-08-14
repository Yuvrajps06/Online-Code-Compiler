import type { SubmissionRecord } from "../types/submission.js";

function sanitizeOutput(value: string | null): string {
  if (!value) return "";
  return value
    .replaceAll("/workspace/", "")
    .replaceAll("/tmp/", "")
    .replaceAll("docker:", "runtime:");
}

export function serializeSubmission(record: SubmissionRecord) {
  const result =
    record.status === "queued" || record.status === "running"
      ? null
      : {
          stdout: sanitizeOutput(record.stdout),
          stderr: sanitizeOutput(record.stderr ?? record.error_message),
          exit_code: record.exit_code,
          execution_time: record.execution_time_ms,
          memory_used: record.memory_used_kb
        };

  return {
    submission_id: record.id,
    status: record.status,
    result,
    created_at: record.created_at,
    updated_at: record.updated_at
  };
}
