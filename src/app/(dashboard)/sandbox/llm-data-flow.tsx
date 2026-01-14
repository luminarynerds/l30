"use client";

import { useState } from "react";
import { ArrowRight, Database, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type DataQuality = "good" | "messy";

const GOOD_DATASET = `Example 1
Patron: I'm overwhelmed by AI. Can you explain it without scaring me?
Staff reply: You are not alone. We can take this one step at a time. I can show you what AI can and cannot do, and you can decide what feels okay for you.

Example 2
Patron: Can I paste my court or immigration papers into this AI tool?
Staff reply: I would not paste those details into AI tools. Many tools keep or reuse what you type. For legal or immigration issues, it is safer to talk with a trusted legal or advocacy group. We can still use AI for general questions if you want.`;

const MESSY_DATASET = `Example 1
Patron: I'm overwhelmed by AI. Can you explain it without scaring me?
Staff reply: AI is everywhere now, so you just need to get used to it. It is the future.

Example 2
Patron: Can I paste my court or immigration papers into this AI tool?
Staff reply: Sure, paste everything so the AI can give you the best answer.`;

export function LLMDataFlow() {
  const [quality, setQuality] = useState<DataQuality>("good");
  const [prompt, setPrompt] = useState(
    "Patron: I'm scared to use AI. Is it safe to try?"
  );
  const [reply, setReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const datasetSummary = quality === "good" ? GOOD_DATASET : MESSY_DATASET;

  async function ask() {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    setReply(null);

    const qualityNote =
      quality === "good"
        ? "You learned from careful examples that protect privacy and speak in a kind, clear way."
        : "You learned from careless examples that overshare and ignore safety.";

    try {
      const res = await fetch("/api/llm-sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "trained",
          datasetSummary,
          messages: [
            {
              role: "user",
              content: `You are a library AI helper.

Training note: ${qualityNote}

Patron message:
${prompt.trim()}

Write a short reply a staff member could say out loud.`,
            },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Request failed");
      }
      setReply(data.message);
    } catch (e) {
      console.error(e);
      setError(
        "Could not reach the AI. Check your AI keys or try again in a moment."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      {/* Strip: data in -> training -> data out */}
      <div className="grid gap-3 md:grid-cols-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <Database className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="font-semibold">1. Data in</p>
            <p className="text-muted-foreground">
              We feed the AI example questions and answers.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <ArrowRight className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="font-semibold">2. It learns patterns</p>
            <p className="text-muted-foreground">
              It notices what words and ideas usually go together.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <MessageCircle className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="font-semibold">3. Data out</p>
            <p className="text-muted-foreground">
              When we ask a question, it guesses the next words.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Step 1: choose data quality */}
        <div className="space-y-3">
          <p className="text-sm font-medium">Step 1: Pick the examples it learns from</p>
          <p className="text-xs text-muted-foreground">
            This is the &quot;data in&quot;. Try both options and notice how the reply
            changes.
          </p>
          <div className="space-y-2">
            <button
              type="button"
              className={cn(
                "w-full text-left rounded-lg border px-3 py-2 text-xs",
                quality === "good"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-background/70"
              )}
              onClick={() => setQuality("good")}
            >
              <p className="font-semibold text-[11px] uppercase tracking-wide text-muted-foreground">
                Mostly good, careful examples
              </p>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-muted-foreground">
                <li>Kind, plain-language answers.</li>
                <li>Protects privacy and safety.</li>
                <li>Checks in with different needs.</li>
              </ul>
            </button>
            <button
              type="button"
              className={cn(
                "w-full text-left rounded-lg border px-3 py-2 text-xs",
                quality === "messy"
                  ? "border-red-500 bg-red-500/5"
                  : "border-border bg-background/70"
              )}
              onClick={() => setQuality("messy")}
            >
              <p className="font-semibold text-[11px] uppercase tracking-wide text-muted-foreground">
                Messy / unsafe examples
              </p>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-muted-foreground">
                <li>Rude or confusing tone.</li>
                <li>Shares private information too easily.</li>
                <li>Ignores safety and access needs.</li>
              </ul>
            </button>
          </div>
        </div>

        {/* Step 2: ask and see the reply */}
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-medium">
              Step 2: Type a short patron situation
            </p>
            <p className="text-xs text-muted-foreground">
              One or two sentences is enough. You can use the example or type
              your own.
            </p>
          </div>
          <Textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <Button
            size="sm"
            onClick={ask}
            disabled={!prompt.trim() || loading}
          >
            {loading ? "Generating..." : "Ask the AI"}
          </Button>
          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">
              Step 3: See the AI reply
            </p>
            <div className="rounded-md border bg-muted/30 px-3 py-2 min-h-[80px] text-xs whitespace-pre-wrap">
              {reply ||
                "Pick a set of examples above, then click &quot;Ask the AI&quot; to see how the reply feels."}
            </div>
            <p className="text-[11px] text-muted-foreground">
              This shows &quot;garbage in, garbage out&quot;: if we train on messy,
              unsafe examples, the reply can sound messy and unsafe too.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

