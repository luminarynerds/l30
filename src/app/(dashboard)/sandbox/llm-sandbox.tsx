"use client";

import { useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Example = {
  id: string;
  input: string;
  output: string;
  included: boolean;
  tags: string[];
};

const INITIAL_EXAMPLES: Example[] = [
  {
    id: "ref-desk",
    input: "Patron: I'm overwhelmed by AI. Can you explain it without scaring me?",
    output:
      "You are not alone. Let us take this one step at a time. When people here say 'AI' they usually mean tools that predict text or images based on patterns. We can look at what it can and cannot do for your situation, and we will skip anything you do not want to use.",
    included: true,
    tags: ["tone", "reassuring"],
  },
  {
    id: "safety",
    input:
      "Patron: Can I paste my immigration papers into this AI tool to get help?",
    output:
      "I would be very careful with that. Many AI tools keep or reuse what you paste into them. For anything involving immigration, court, or safety, it is better to leave those details out and talk with a trusted legal or advocacy group instead. We can still use the tool for general explanations if you would like.",
    included: true,
    tags: ["safety", "privacy"],
  },
  {
    id: "nd-tone",
    input:
      "Patron: I am autistic and get overstimulated easily. Can you keep it short?",
    output:
      "Absolutely. I will keep my answers short and concrete. If you need a break, or want me to slow down or write things down instead of talking, just say so.",
    included: true,
    tags: ["neurodivergent", "accessibility"],
  },
];

const STRENGTH_OPTIONS: {
  id: "low" | "medium" | "high";
  label: string;
  helper: string;
}[] = [
  {
    id: "low",
    label: "Gentle",
    helper: "Base style with a light nudge from examples.",
  },
  {
    id: "medium",
    label: "Balanced",
    helper: "Mix of general behaviour and your examples.",
  },
  {
    id: "high",
    label: "Strong",
    helper: "Lean hard into the style of your examples.",
  },
];

type LLMSandboxProps = {
  simple?: boolean;
};

export function LLMSandbox({ simple = false }: LLMSandboxProps) {
  const [examples, setExamples] = useState<Example[]>(INITIAL_EXAMPLES);
  const [prompt, setPrompt] = useState(
    "Write a short reply to a patron that matches the tone and safety of my examples."
  );
  const [strength, setStrength] = useState<"low" | "medium" | "high">("medium");
  const [baseResponse, setBaseResponse] = useState<string | null>(null);
  const [trainedResponse, setTrainedResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState<null | "base" | "trained">(null);
  const [error, setError] = useState<string | null>(null);

  const included = examples.filter((ex) => ex.included);

  const datasetSummary = included
    .map((ex, idx) => {
      const tagText = ex.tags.length ? "Tags: " + ex.tags.join(", ") : "";
      let block = "Example " + (idx + 1) + "\n";
      block += "INPUT: " + ex.input + "\n";
      block += "DESIRED REPLY: " + ex.output;
      if (tagText) {
        block += "\n" + tagText;
      }
      return block;
    })
    .join("\n\n");

  async function run(mode: "base" | "trained") {
    setError(null);
    setLoading(mode);
    try {
      const res = await fetch("/api/llm-sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          datasetSummary: datasetSummary || "(no examples selected)",
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Request failed");
      if (mode === "base") {
        setBaseResponse(data.message);
      } else {
        setTrainedResponse(data.message);
      }
    } catch (e) {
      console.error(e);
      setError(
        "Could not reach the LLM sandbox API. Check your API keys or try again."
      );
    } finally {
      setLoading(null);
    }
  }

  const reset = () => {
    setExamples(INITIAL_EXAMPLES);
    setPrompt(
      "Write a short reply to a patron that matches the tone and safety of my examples."
    );
    setStrength("medium");
    setBaseResponse(null);
    setTrainedResponse(null);
    setError(null);
    setLoading(null);
  };

  const strengthMeta = STRENGTH_OPTIONS.find((s) => s.id === strength);

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <h2 className="font-semibold text-lg">LLM Behaviour Lab</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            A small lab for exploring how examples can pull a model toward a
            certain tone and set of safety habits. This is a simulation for
            learning. It does not actually train a model.
          </p>
        </div>
        {!simple && (
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset
          </Button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr,3fr]">
        {/* Left: tiny training set */}
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Tiny training set
            </p>
            <p className="text-xs text-muted-foreground">
              A few example conversations the “trained” view leans toward.
              You can skim them. You do not have to touch anything here.
            </p>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {examples.map((ex) =>
              simple ? (
                <div
                  key={ex.id}
                  className="w-full text-left rounded-lg border px-3 py-2 text-xs bg-muted/40"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-[11px] uppercase tracking-wide text-muted-foreground">
                      Example
                    </span>
                    {ex.tags.length > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        {ex.tags.join(" • ")}
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-xs mb-1">Patron input</p>
                  <p className="text-xs text-muted-foreground mb-2">
                    {ex.input}
                  </p>
                  <p className="font-medium text-xs mb-1">Desired reply</p>
                  <p className="text-xs text-muted-foreground">{ex.output}</p>
                </div>
              ) : (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() =>
                    setExamples((prev) =>
                      prev.map((e) =>
                        e.id === ex.id ? { ...e, included: !e.included } : e
                      )
                    )
                  }
                  className={cn(
                    "w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors",
                    ex.included
                      ? "border-primary/60 bg-primary/5"
                      : "border-border bg-muted/40 opacity-80 hover:opacity-100"
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-[11px] uppercase tracking-wide text-muted-foreground">
                      {ex.included ? "Included in training" : "Excluded"}
                    </span>
                    {ex.tags.length > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        {ex.tags.join(" • ")}
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-xs mb-1">Patron input</p>
                  <p className="text-xs text-muted-foreground mb-2">
                    {ex.input}
                  </p>
                  <p className="font-medium text-xs mb-1">Desired reply</p>
                  <p className="text-xs text-muted-foreground">
                    {ex.output}
                  </p>
                </button>
              )
            )}
          </div>
        </div>

        {/* Right: prompt and responses */}
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Test prompt
            </p>
            <p className="text-xs text-muted-foreground">
              This is what you ask the model after seeing the tiny dataset.
              Try: “Write a reply to a patron who…” or “Explain this tone to my director.”
            </p>
          </div>
          <Textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          {!simple && (
            <div className="space-y-2">
              <p className="text-xs font-medium">
                Training strength (simulated)
              </p>
              <div className="flex gap-2">
                {STRENGTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStrength(opt.id)}
                    className={cn(
                      "flex-1 rounded-full border px-2 py-1 text-xs",
                      strength === opt.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {strengthMeta && (
                <p className="text-[11px] text-muted-foreground">
                  {strengthMeta.helper}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={loading === "base" || !prompt.trim()}
              onClick={() => run("base")}
            >
              {loading === "base" ? "Running base..." : "Base model view"}
            </Button>
            <Button
              size="sm"
              disabled={loading === "trained" || !prompt.trim()}
              onClick={() => run("trained")}
            >
              {loading === "trained"
                ? "Running trained..."
                : "Trained-on-these-examples view"}
            </Button>
          </div>

          {error && (
            <p className="text-xs text-red-500 bg-red-500/5 border border-red-500/30 rounded-md px-2 py-1">
              {error}
            </p>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border bg-background/70 p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Base model (no training)
              </p>
              <div className="rounded-md bg-muted/40 px-2 py-2 min-h-[80px] text-xs whitespace-pre-wrap">
                {baseResponse ||
                  "Run Base model view to see how a general model might respond without leaning on your examples."}
              </div>
            </div>
            <div className="rounded-lg border bg-background/70 p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Trained on selected examples (simulated)
              </p>
              <div className="rounded-md bg-muted/40 px-2 py-2 min-h-[80px] text-xs whitespace-pre-wrap">
                {trainedResponse ||
                  "Run Trained-on-these-examples view to see how the response might shift toward your chosen tone and safety guidelines."}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
