export const PROMPT_MAKEOVER_BASE_PROMPT =
  "Write my whole essay about how climate change hurts cities. Make it sound smart and get it done fast.";

const safetyHints = ["don't", "do not", "avoid", "without sharing", "privacy"];
const toneHints = ["please", "tone", "voice", "kind", "short", "plain"];

export type PromptInsightId = "context" | "safety" | "tone";

export const promptInsightLabels: Record<PromptInsightId, string> = {
  context: "Adds context or constraints",
  safety: "Flags privacy/safety boundaries",
  tone: "Sets tone or format expectations",
};

export function getPromptInsights(prompt: string) {
  const normalized = prompt.toLowerCase();
  return {
    context: normalized.length > PROMPT_MAKEOVER_BASE_PROMPT.length,
    safety: safetyHints.some((hint) => normalized.includes(hint)),
    tone: toneHints.some((hint) => normalized.includes(hint)),
  };
}
