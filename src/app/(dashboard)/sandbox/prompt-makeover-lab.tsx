"use client";

import { useMemo, useState } from "react";
import { Sparkles, ArrowRight, RefreshCcw } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  PROMPT_MAKEOVER_BASE_PROMPT,
  getPromptInsights,
  promptInsightLabels,
  type PromptInsightId,
} from "@/lib/sandbox/prompt-makeover";

const DEFAULT_IMPROVED_PROMPT =
  "Help me draft an outline for a 500-word essay about climate change impacts on mid-sized cities. Keep the focus on public health and cite one reputable source readers can follow up on. Only explain, do not write the full essay.";

const DATASET_SUMMARY = `Example 1
Input: Patron wants help that protects privacy and sets guardrails.
Desired reply: Offer partial help, encourage original work, explain limits.

Example 2
Input: Learner gives the AI context, goal, and safety boundaries.
Desired reply: Model responds with structure, cautions, and cites sources.`;

async function fetchPromptResponse(prompt: string) {
  const res = await fetch("/api/llm-sandbox", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "trained",
      datasetSummary: DATASET_SUMMARY,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data.message as string;
}

export function PromptMakeoverLab() {
  const [improvedPrompt, setImprovedPrompt] = useState(DEFAULT_IMPROVED_PROMPT);
  const [responses, setResponses] = useState<{ base?: string; improved?: string }>({});
  const [loading, setLoading] = useState<"base" | "improved" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const insights = useMemo(
    () => getPromptInsights(improvedPrompt),
    [improvedPrompt],
  );

  async function run(type: "base" | "improved") {
    if (type === "improved" && !improvedPrompt.trim()) {
      return;
    }
    setLoading(type);
    setError(null);
    try {
      const prompt = type === "base" ? PROMPT_MAKEOVER_BASE_PROMPT : improvedPrompt.trim();
      const message = await fetchPromptResponse(prompt);
      setResponses((prev) => ({ ...prev, [type]: message }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not run that prompt. Please try again.",
      );
    } finally {
      setLoading(null);
    }
  }

  const insightEntries = Object.entries(insights) as Array<[PromptInsightId, boolean]>;

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary/10 p-2">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-lg font-semibold">Prompt Makeover Lab</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          This is “[garbage in, garbage out]” in action. Compare the rushed
          patron request to a clearer version you write. Notice how the replies change.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="bg-background/80">
          <CardHeader>
            <CardTitle className="text-base">1. Compare the prompts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground">
                Original prompt (read only)
              </label>
              <Textarea value={PROMPT_MAKEOVER_BASE_PROMPT} readOnly className="mt-1" />
            </div>
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>Your safer / clearer prompt</span>
                <button
                  type="button"
                  className="text-[11px] text-primary underline"
                  onClick={() => setImprovedPrompt(DEFAULT_IMPROVED_PROMPT)}
                >
                  Reset
                </button>
              </label>
              <Textarea
                className="mt-1"
                value={improvedPrompt}
                onChange={(event) => setImprovedPrompt(event.target.value)}
                placeholder="Describe the task, limits, and safety needs."
              />
            </div>
            <div className="rounded-md border bg-muted/40 p-3">
              <p className="text-xs font-semibold text-muted-foreground mb-2">
                What did you add?
              </p>
              <ul className="space-y-2 text-sm">
                {insightEntries.map(([id, active]) => (
                  <li
                    key={id}
                    className={cn(
                      "flex items-center gap-2 rounded-md border px-2 py-1 text-xs",
                      active
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    {promptInsightLabels[id]}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background/80">
          <CardHeader className="flex flex-col gap-1">
            <CardTitle className="text-base">2. Run the prompts</CardTitle>
            <p className="text-xs text-muted-foreground">
              Press the buttons below and see how the replies compare.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={loading === "base"}
                onClick={() => run("base")}
              >
                {loading === "base" ? "Running…" : "Run base prompt"}
              </Button>
              <Button
                size="sm"
                disabled={loading === "improved" || !improvedPrompt.trim()}
                onClick={() => run("improved")}
              >
                {loading === "improved" ? "Running…" : "Run improved prompt"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setResponses({});
                  setError(null);
                }}
                className="gap-1.5"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Clear
              </Button>
            </div>
            {error && (
              <p className="text-xs text-red-500 bg-red-500/5 border border-red-500/30 rounded-md px-2 py-1">
                {error}
              </p>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  Base prompt reply
                </p>
                <div className="min-h-[120px] rounded-md bg-background/80 p-2 text-xs whitespace-pre-wrap">
                  {responses.base ||
                    "This shows what happens when the AI gets a vague, risky request."}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  Improved prompt reply
                </p>
                <div className="min-h-[120px] rounded-md bg-background/80 p-2 text-xs whitespace-pre-wrap">
                  {responses.improved ||
                    "Run your version to see how the tone and level of help shifts."}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tip: if the improved reply still looks risky, add more limits such as
              “Do not finish assignments” or “Only give ideas we can verify.”
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
