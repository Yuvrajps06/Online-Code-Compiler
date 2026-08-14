import { pool } from "./pool.js";
import type { SubmissionRecord, SubmissionResult, SubmissionStatus } from "../types/submission.js";

type CreateSubmissionInput = {
  id: string;
  language: string;
  sourceCode: string;
  stdin: string;
  timeLimitMs: number;
  memoryLimitMb: number;
};

function mapRow(row: Record<string, unknown>): SubmissionRecord {
  return {
    id: row.id as string,
    language: row.language as string,
    source_code: row.source_code as string,
    stdin: row.stdin as string,
    time_limit_ms: Number(row.time_limit_ms),
    memory_limit_mb: Number(row.memory_limit_mb),
    status: row.status as SubmissionStatus,
    stdout: row.stdout as string | null,
    stderr: row.stderr as string | null,
    exit_code: row.exit_code === null ? null : Number(row.exit_code),
    execution_time_ms: row.execution_time_ms === null ? null : Number(row.execution_time_ms),
    memory_used_kb: row.memory_used_kb === null ? null : Number(row.memory_used_kb),
    error_message: row.error_message as string | null,
    created_at: (row.created_at as Date).toISOString(),
    updated_at: (row.updated_at as Date).toISOString()
  };
}

export async function createSubmission(input: CreateSubmissionInput): Promise<SubmissionRecord> {
  const result = await pool.query(
    `insert into submissions
      (id, language, source_code, stdin, time_limit_ms, memory_limit_mb, status)
     values ($1, $2, $3, $4, $5, $6, 'queued')
     returning *`,
    [input.id, input.language, input.sourceCode, input.stdin, input.timeLimitMs, input.memoryLimitMb]
  );
  return mapRow(result.rows[0]);
}

export async function getSubmission(id: string): Promise<SubmissionRecord | null> {
  const result = await pool.query("select * from submissions where id = $1", [id]);
  return result.rowCount === 0 ? null : mapRow(result.rows[0]);
}

export async function updateStatus(id: string, status: SubmissionStatus): Promise<void> {
  await pool.query("update submissions set status = $2, updated_at = now() where id = $1", [id, status]);
}

export async function completeSubmission(id: string, status: SubmissionStatus, result: SubmissionResult, errorMessage: string | null): Promise<void> {
  await pool.query(
    `update submissions
       set status = $2,
           stdout = $3,
           stderr = $4,
           exit_code = $5,
           execution_time_ms = $6,
           memory_used_kb = $7,
           error_message = $8,
           updated_at = now()
     where id = $1`,
    [
      id,
      status,
      result.stdout,
      result.stderr,
      result.exit_code,
      result.execution_time,
      result.memory_used,
      errorMessage
    ]
  );
}
