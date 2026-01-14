import { describe, expect, it } from "vitest";
import type { Scenario } from "@/lib/sandbox/red-flag";
import { isScenarioComplete } from "@/lib/sandbox/red-flag";

const scenario: Scenario = {
  id: "test",
  title: "Test",
  saferRewrite: "",
  patronScript: "",
  checklist: [],
  text: [
    { id: "1", content: "Name", isSensitive: true },
    { id: "2", content: " details ", isSensitive: false },
    { id: "3", content: "Case number", isSensitive: true },
  ],
};

describe("isScenarioComplete", () => {
  it("returns false when not all sensitive chunks are selected", () => {
    expect(isScenarioComplete(new Set(["1"]), scenario)).toBe(false);
  });

  it("returns true when every sensitive chunk is selected", () => {
    expect(isScenarioComplete(new Set(["1", "3"]), scenario)).toBe(true);
  });
});
