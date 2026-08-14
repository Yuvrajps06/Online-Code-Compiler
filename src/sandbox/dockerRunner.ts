import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { env } from "../config/env.js";
import type { LanguageConfig } from "../config/languages.js";
import type { SubmissionResult } from "../types/submission.js";

type RunInput = {
  language: LanguageConfig;
  sourceCode: string;
  stdin: string;
  timeLimitMs: number;
  memoryLimitMb: number;
};

type ProcessResult = {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
};

function capOutput(value: string): string {
  const buffer = Buffer.from(value, "utf8");
  if (buffer.byteLength <= env.SANDBOX_OUTPUT_LIMIT_BYTES) return value;
  return buffer.subarray(0, env.SANDBOX_OUTPUT_LIMIT_BYTES).toString("utf8") + "\n[output truncated]";
}

function execDocker(args: string[], stdin: string, timeoutMs: number): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(env.DOCKER_BIN, args, {
      stdio: ["pipe", "pipe", "pipe"],
      env: { PATH: process.env.PATH ?? "/usr/bin:/bin" }
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      settled = true;
      child.kill("SIGKILL");
      resolve({
        stdout: capOutput(stdout),
        stderr: capOutput(stderr + "\nexecution timed out"),
        exitCode: null,
        timedOut: true
      });
    }, timeoutMs + 1000);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      if (!settled) reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (!settled) {
        resolve({
          stdout: capOutput(stdout),
          stderr: capOutput(stderr),
          exitCode: code,
          timedOut: false
        });
      }
    });

    child.stdin.end(stdin);
  });
}

export async function runInDocker(input: RunInput): Promise<{ status: "completed" | "error"; result: SubmissionResult; errorMessage: string | null }> {
  const baseDir = env.SANDBOX_WORKDIR ?? tmpdir();
  await mkdir(baseDir, { recursive: true });
  const dir = await mkdtemp(join(baseDir, "compiler-"));
  await chmod(dir, 0o755);
  const sourcePath = join(dir, input.language.sourceFile);
  const startedAt = process.hrtime.bigint();

  try {
    await writeFile(sourcePath, input.sourceCode, { mode: 0o644 });

    const command = input.language.compileCommand
      ? [...input.language.compileCommand, "&&", ...input.language.runCommand]
      : input.language.runCommand;

    const args = [
      "run",
      "--rm",
      "-i",
      "--network",
      env.SANDBOX_NETWORK,
      "--memory",
      `${input.memoryLimitMb}m`,
      "--memory-swap",
      `${input.memoryLimitMb}m`,
      "--cpus",
      "1",
      "--ulimit",
      `cpu=${Math.ceil(input.timeLimitMs / 1000) + 1}`,
      "--pids-limit",
      String(env.SANDBOX_PIDS_LIMIT),
      "--read-only",
      "--cap-drop",
      "ALL",
      "--security-opt",
      "no-new-privileges",
      "--tmpfs",
      `/tmp:rw,noexec,nosuid,size=${env.SANDBOX_TMPFS_SIZE_MB}m`,
      "-v",
      `${dir}:/workspace:ro`,
      "-w",
      "/workspace",
      input.language.image,
      "timeout",
      `${Math.ceil(input.timeLimitMs / 1000)}s`,
      ...command
    ];

    const processResult = await execDocker(args, input.stdin, input.timeLimitMs);
    const elapsedMs = Number((process.hrtime.bigint() - startedAt) / 1_000_000n);
    const timedOut = processResult.timedOut || processResult.exitCode === 124;
    const status = processResult.exitCode === 0 ? "completed" : "error";
    const stderr = timedOut && !processResult.stderr.includes("timed out") ? `${processResult.stderr}\nexecution timed out` : processResult.stderr;

    return {
      status,
      result: {
        stdout: processResult.stdout,
        stderr,
        exit_code: processResult.exitCode,
        execution_time: elapsedMs,
        memory_used: null
      },
      errorMessage: status === "error" ? (timedOut ? "execution timed out" : "program exited with error") : null
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
