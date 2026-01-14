import { describe, expect, it } from "vitest";
import {
  buildPatronQuestionsText,
  isAnswerCautious,
} from "@/lib/sandbox/deepfake";

describe("deepfake helper logic", () => {
  it("treats suspicious media as needing more checking", () => {
    expect(isAnswerCautious("check", "suspicious")).toBe(true);
    expect(isAnswerCautious("ok", "suspicious")).toBe(false);
  });

  it("treats benign media as ok when marked okay", () => {
    expect(isAnswerCautious("ok", "benign")).toBe(true);
    expect(isAnswerCautious("check", "benign")).toBe(false);
  });

  it("builds newline-separated clipboard copy", () => {
    const text = buildPatronQuestionsText(["First", "Second"]);
    expect(text).toBe("First\nSecond");
  });
});
