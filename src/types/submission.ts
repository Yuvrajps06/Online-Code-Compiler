export type SubmissionStatus = "queued" | "running" | "completed" | "error";

export type SubmissionResult = {
  stdout: string;
  stderr: string;
  exit_code: number | null;
  execution_time: number | null;
  memory_used: number | null;
};

export type SubmissionRecord = {
  id: string;
  language: string;
  source_code: string;
  stdin: string;
  time_limit_ms: number;
  memory_limit_mb: number;
  status: SubmissionStatus;
  stdout: string | null;
  stderr: string | null;
  exit_code: number | null;
  execution_time_ms: number | null;
  memory_used_kb: number | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type SubmissionJob = {
  submissionId: string;
};
