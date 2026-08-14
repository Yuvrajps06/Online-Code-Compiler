import { describe, expect, it } from "vitest";
import { submitSchema } from "../src/api/validation.js";

describe("submit validation", () => {
  it("accepts a minimal python submission", () => {
    const parsed = submitSchema.parse({
      language: "python",
      source_code: "print('hello')"
    });

    expect(parsed.stdin).toBe("");
    expect(parsed.language).toBe("python");
  });

  it("rejects unsupported languages", () => {
    expect(() =>
      submitSchema.parse({
        language: "ruby",
        source_code: "puts 'hello'"
      })
    ).toThrow();
  });

  it("rejects invalid resource limits", () => {
    expect(() =>
      submitSchema.parse({
        language: "python",
        source_code: "print('hello')",
        time_limit: -1
      })
    ).toThrow();
  });
});
