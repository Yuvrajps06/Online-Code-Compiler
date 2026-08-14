import { describe, expect, it } from "vitest";
import { runInDocker } from "../src/sandbox/dockerRunner.js";
import { languages } from "../src/config/languages.js";

const python = languages.python;

describe("python sandbox integration", () => {
  it("runs hello world", async () => {
    const result = await runInDocker({
      language: python,
      sourceCode: "print('hello')",
      stdin: "",
      timeLimitMs: 2000,
      memoryLimitMb: 128
    });

    expect(result.status).toBe("completed");
    expect(result.result.stdout.trim()).toBe("hello");
    expect(result.result.exit_code).toBe(0);
  });

  it("passes stdin", async () => {
    const result = await runInDocker({
      language: python,
      sourceCode: "import sys\nprint(sys.stdin.read().upper())",
      stdin: "abc",
      timeLimitMs: 2000,
      memoryLimitMb: 128
    });

    expect(result.result.stdout.trim()).toBe("ABC");
  });

  it("kills infinite loops", async () => {
    const result = await runInDocker({
      language: python,
      sourceCode: "while True:\n    pass",
      stdin: "",
      timeLimitMs: 1000,
      memoryLimitMb: 128
    });

    expect(result.status).toBe("error");
    expect(result.result.stderr).toContain("timed out");
  }, 10000);

  it("enforces memory limits", async () => {
    const result = await runInDocker({
      language: python,
      sourceCode: "x = bytearray(512 * 1024 * 1024)\nprint(len(x))",
      stdin: "",
      timeLimitMs: 3000,
      memoryLimitMb: 64
    });

    expect(result.status).toBe("error");
    expect(result.result.exit_code).not.toBe(0);
  }, 10000);
});
