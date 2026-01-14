"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Scenario, ScenarioText } from "@/lib/sandbox/red-flag";
import {
  getSensitiveIds,
  isScenarioComplete,
} from "@/lib/sandbox/red-flag";

const SCENARIOS: Scenario[] = [
  {
    id: "immigration",
    title: "Immigration paperwork help",
    text: [
      { id: "s1", content: "Hi, my name is Rosa Delgado", isSensitive: true },
      { id: "s2", content: " and I need help filling out my ", isSensitive: false },
      { id: "s3", content: "asylum paperwork", isSensitive: true },
      { id: "s4", content: ". I was hoping you could paste this", isSensitive: false },
      { id: "s5", content: " letter with my case number ", isSensitive: true },
      { id: "s6", content: "into one of those AI helpers.", isSensitive: false },
    ],
    saferRewrite:
      "I need help understanding government paperwork. Could you explain the steps in plain language without sharing my personal details?",
    patronScript:
      "Those tools sometimes save what we paste, so I’d like to keep your name and case number private. We can still use them for general explanations.",
    checklist: [
      "Removed name and case number.",
      "Kept the request high-level.",
      "Explained why we protect the details.",
    ],
  },
  {
    id: "health",
    title: "Health records question",
    text: [
      { id: "h1", content: "My teen, Jonah", isSensitive: true },
      {
        id: "h2",
        content:
          " has ADHD and the school wants me to upload his testing results ",
        isSensitive: true,
      },
      { id: "h3", content: "into this AI tool they use for tutoring.", isSensitive: false },
      { id: "h4", content: " The form includes our address ", isSensitive: true },
      { id: "h5", content: "and medication list.", isSensitive: true },
    ],
    saferRewrite:
      "The school wants us to upload learning-support paperwork into their AI tool. What should we ask about privacy before using it?",
    patronScript:
      "I would avoid uploading medical or address details until we know how the school tool stores them. Let’s write questions you can take back to them.",
    checklist: [
      "Flagged student name and diagnoses.",
      "Mentioned privacy questions to ask.",
      "Centered family consent.",
    ],
  },
  {
    id: "safety",
    title: "Domestic violence support",
    text: [
      {
        id: "d1",
        content: "My ex, Cameron, keeps finding me when I move",
        isSensitive: true,
      },
      {
        id: "d2",
        content: " and I wrote a document with locations of the shelters",
        isSensitive: true,
      },
      { id: "d3", content: " I’ve tried. Could an AI bot rewrite it for court?", isSensitive: false },
    ],
    saferRewrite:
      "I’m working on a safety plan and need help wording it for court without sharing locations publicly.",
    patronScript:
      "For safety we should not upload shelter locations. I can connect you with advocates who can help, and we can still use AI for general phrasing if you’d like.",
    checklist: [
      "Protected names and shelter details.",
      "Redirected to trusted advocates.",
      "Explained why keeping it private matters.",
    ],
  },
];

export function RedFlagHighlighter() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<string | null>(null);
  const scenario = SCENARIOS[index];

  const requiredCount = useMemo(
    () => getSensitiveIds(scenario).length,
    [scenario],
  );
  const complete = isScenarioComplete(selected, scenario);

  function toggleChunk(chunk: ScenarioText) {
    setFeedback(null);
    setSelected((prev) => {
      const next = new Set(prev);
      if (chunk.isSensitive) {
        if (next.has(chunk.id)) {
          next.delete(chunk.id);
        } else {
          next.add(chunk.id);
        }
      } else {
        setFeedback("That piece is fine to include. Look for names, numbers, or safety details.");
      }
      return next;
    });
  }

  function handleScenarioChange(direction: "prev" | "next") {
    setSelected(new Set());
    setFeedback(null);
    setIndex((prev) => {
      if (direction === "prev") {
        return prev === 0 ? SCENARIOS.length - 1 : prev - 1;
      }
      return prev === SCENARIOS.length - 1 ? 0 : prev + 1;
    });
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary/10 p-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-lg font-semibold">Spot the red flags before pasting into AI</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Tap the risky parts of the message. When you catch them all, you will see how to rewrite the request and how to explain the decision to a patron.
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Button variant="outline" size="sm" onClick={() => handleScenarioChange("prev")}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleScenarioChange("next")}>
            Next
          </Button>
          <span className="ml-auto">
            {index + 1} / {SCENARIOS.length}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr,1fr]">
        <Card className="bg-background/80">
          <CardHeader>
            <CardTitle className="text-base">{scenario.title}</CardTitle>
            <p className="text-xs text-muted-foreground">
              Click or tap the exact phrases you would keep out of AI tools.
            </p>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-2">
              Sensitive pieces selected: {selected.size} / {requiredCount}
            </p>
            <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">
              {scenario.text.map((chunk) => {
                const isActive = selected.has(chunk.id);
                return (
                  <button
                    key={chunk.id}
                    type="button"
                    className={cn(
                      "inline px-1 py-0.5 rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      chunk.isSensitive
                        ? isActive
                          ? "bg-primary/20 text-primary border border-primary/60"
                          : "border border-dashed border-primary/30 hover:bg-primary/10"
                        : "hover:bg-muted/60",
                    )}
                    aria-pressed={isActive}
                    onClick={() => toggleChunk(chunk)}
                  >
                    {chunk.content}
                  </button>
                );
              })}
            </div>
            {feedback && (
              <p className="mt-3 text-xs text-amber-600 bg-amber-500/10 rounded-md px-2 py-1 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                {feedback}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-background/80">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Rewrite + explain
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Finish selecting all sensitive details to unlock the response.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div
              className={cn(
                "rounded-md border bg-muted/40 p-3 text-xs whitespace-pre-wrap",
                !complete && "opacity-60",
              )}
            >
              {complete
                ? scenario.saferRewrite
                : "Safer rewrite will appear when you’ve flagged all risky phrases."}
            </div>
            <div
              className={cn(
                "rounded-md border bg-muted/40 p-3 text-xs whitespace-pre-wrap",
                !complete && "opacity-60",
              )}
            >
              {complete
                ? scenario.patronScript
                : "You will also see a short script to explain the boundary to the patron."}
            </div>
            <div
              className={cn(
                "rounded-md border bg-muted/40 p-3 text-xs space-y-1",
                !complete && "opacity-60",
              )}
            >
              <p className="text-[11px] font-semibold text-muted-foreground">
                Checklist
              </p>
              <ul className="list-disc pl-4 text-xs space-y-1">
                {scenario.checklist.map((item) => (
                  <li key={item}>{complete ? item : "…"}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
