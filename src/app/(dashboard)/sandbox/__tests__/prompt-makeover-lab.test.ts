import { describe, expect, it } from "vitest";
import {
  PROMPT_MAKEOVER_BASE_PROMPT,
  getPromptInsights,
} from "@/lib/sandbox/prompt-makeover";

describe("getPromptInsights", () => {
  it("flags longer prompts as adding context", () => {
    const result = getPromptInsights(
      `${PROMPT_MAKEOVER_BASE_PROMPT} Add 200 more words about context.`,
    );
    expect(result.context).toBe(true);
  });

  it("detects privacy phrasing", () => {
    const result = getPromptInsights("Explain how to help a patron and don't share their name.");
    expect(result.safety).toBe(true);
  });

  it("detects tone cues", () => {
    const result = getPromptInsights("Please keep a calm tone and stay kind.");
    expect(result.tone).toBe(true);
  });
});
