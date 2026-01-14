"use client";

import { useState } from "react";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type ScenarioId = "overwhelmed" | "immigration" | "nd" | "job-help";

type Scenario = {
  id: ScenarioId;
  label: string;
  description: string;
  situation: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: "overwhelmed",
    label: "Patron overwhelmed by AI",
    description: "They feel nervous and do not want a lot of hype.",
    situation:
      "Patron: Everyone keeps talking about AI. It makes me anxious. I do not want to break anything or make a mistake.",
  },
  {
    id: "immigration",
    label: "Immigration / court papers",
    description: "They want to paste sensitive documents into a tool.",
    situation:
      "Patron: I have immigration and court papers. Can I paste them into this AI tool so it can tell me what to do?",
  },
  {
    id: "nd",
    label: "Neurodivergent patron",
    description: "They ask for clear, short steps and pacing.",
    situation:
      "Patron: I am autistic and get overwhelmed easily. Can you explain AI without too many words and let me take breaks?",
  },
  {
    id: "job-help",
    label: "Job application help",
    description:
      "They want help with forms and are worried about sharing details.",
    situation:
      "Patron: I need help with a job application. Is it okay to use AI for my resume and answers, or is that risky?",
  },
];

type CoachState = "idle" | "loading" | "error";

export function PatronTalkCoach() {
  const [selectedId, setSelectedId] = useState<ScenarioId>("overwhelmed");
  const [message, setMessage] = useState(
    SCENARIOS.find((s) => s.id === "overwhelmed")?.situation ?? ""
  );
  const [coachReply, setCoachReply] = useState<string | null>(null);
  const [state, setState] = useState<CoachState>("idle");
  const [error, setError] = useState<string | null>(null);

  const selectedScenario = SCENARIOS.find((s) => s.id === selectedId)!;

  const handleScenarioClick = (scenario: Scenario) => {
    setSelectedId(scenario.id);
    setMessage(scenario.situation);
    setCoachReply(null);
    setError(null);
    setState("idle");
  };

  const askCoach = async () => {
    if (!message.trim() || state === "loading") return;
    setState("loading");
    setError(null);
    setCoachReply(null);

    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonTitle: "Patron Talk Coach",
          lessonSummary:
            "Practice safe, kind patron conversations about AI, privacy, and access needs.",
          messages: [
            {
              role: "user",
              content: `You are coaching a library staff member. They want a short script they could say out loud in this situation:\n\n${message.trim()}\n\nKeep it kind, concrete, and safe. Offer options and respect the patron's comfort level.`,
            },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Request failed");
      }
      setCoachReply(data.message);
      setState("idle");
    } catch (e) {
      console.error(e);
      setError(
        "Could not reach the coach. Check your AI keys or try again in a moment."
      );
      setState("error");
    }
  };

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Bot className="h-5 w-5 text-primary" />
        </div>
        <div className="space-y-1">
          <h2 className="font-semibold text-lg">Patron Talk Coach</h2>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Pick a situation, adjust the words if you want, and ask for a short
            script you could say to a patron.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.2fr,1.8fr]">
        {/* Scenarios */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            1. Choose a patron situation
          </p>
          <div className="space-y-2">
            {SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleScenarioClick(scenario)}
                className={cn(
                  "w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors",
                  selectedId === scenario.id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background/70 hover:bg-background"
                )}
              >
                <p className="font-semibold text-[11px] uppercase tracking-wide text-muted-foreground">
                  {scenario.label}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {scenario.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Message + reply */}
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              2. Edit the situation if you want
            </p>
            <p className="text-xs text-muted-foreground">
              One or two sentences is enough. You can change any details to
              match what you see at your desk.
            </p>
          </div>
          <Textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <div className="space-y-2">
            <Button
              size="sm"
              onClick={askCoach}
              disabled={!message.trim() || state === "loading"}
            >
              {state === "loading" ? "Writing a script..." : "3. Write what I could say"}
            </Button>
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">
              Suggested words you could say
            </p>
            <div className="rounded-md border bg-muted/30 px-3 py-2 min-h-[80px] text-xs whitespace-pre-wrap">
              {coachReply ||
                "Pick a situation and click the button to see a possible script. You can keep, edit, or discard anything you do not like."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

