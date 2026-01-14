"use client";

import { useState } from "react";
import { Copy, Eye, HelpCircle, ShieldQuestion, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  buildPatronQuestionsText,
  isAnswerCautious,
  type Reality,
} from "@/lib/sandbox/deepfake";

export type MediaCard = {
  id: string;
  title: string;
  summary: string;
  clues: string[];
  reality: Reality;
  followUps: string[];
  patronQuestions: string[];
};

const CARDS: MediaCard[] = [
  {
    id: "budget-cut",
    title: "Screenshot: City shutting the library",
    summary:
      "Image of a social post claiming the city council voted to close the main branch tomorrow.",
    clues: [
      "Screenshot has no date or outlet logo.",
      "Comments cropped out; no source link.",
      "Urgent tone urging people to 'share before they delete it.'",
    ],
    reality: "suspicious",
    followUps: [
      "Check the actual council agenda/newsroom.",
      "Look for other outlets covering the decision.",
      "Ask when and where this was first posted.",
    ],
    patronQuestions: [
      "Where did you first see this?",
      "Does the city website mention the vote?",
      "Can we find the original announcement?",
    ],
  },
  {
    id: "ai-celebrity",
    title: "Viral video: Celebrity spotted at library",
    summary:
      "Short clip shows a famous singer launching a new reading club at your branch.",
    clues: [
      "Movements look stiff and hands blur.",
      "No audio from the room, only music.",
      "Lighting looks different than your building.",
    ],
    reality: "suspicious",
    followUps: [
      "Search news releases from the celebrity or publisher.",
      "See if the library’s security footage / staff confirm.",
      "Check if earlier posts use the same footage with another location.",
    ],
    patronQuestions: [
      "Did any news outlets cover this visit?",
      "Does the singer’s official page mention the tour?",
      "Could this be old footage reused with a new caption?",
    ],
  },
  {
    id: "storytime-update",
    title: "Photo: Storytime moved outdoors",
    summary:
      "Photo shows today’s storytime happening in the courtyard with a weather update.",
    clues: [
      "Photo uses today's weather conditions.",
      "Caption links to the library website.",
      "Staff shirts/logos match official branding.",
    ],
    reality: "benign",
    followUps: [
      "Still worth checking the calendar for the new location.",
      "Confirm the time on the official page.",
    ],
    patronQuestions: [
      "Does the website confirm the outdoor move?",
      "Is there a phone number to verify before going?",
    ],
  },
  {
    id: "grant-email",
    title: "Email: Private grant guarantees $1M",
    summary:
      "Email claims a donor will give the library $1M if you reply within 24 hours with sensitive data.",
    clues: [
      "Uses urgent language and vague sender address.",
      "Asks for passwords and W-9 info.",
      "No record of this grant on public channels.",
    ],
    reality: "suspicious",
    followUps: [
      "Verify sender domain and grant announcement.",
      "Call the official foundation number, not the email link.",
      "Loop in library leadership/IT before responding.",
    ],
    patronQuestions: [
      "Can we verify this offer on the foundation’s site?",
      "Why would they need passwords or personal info?",
      "Can we contact them through a posted phone number instead?",
    ],
  },
];

export function DeepfakeSpottingGallery() {
  const [answers, setAnswers] = useState<Record<string, "ok" | "check">>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  async function handleCopy(card: MediaCard) {
    setCopyError(null);
    const text = buildPatronQuestionsText(card.patronQuestions);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(card.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopyError("Clipboard not available. Select and copy manually.");
    }
  }

  function selectAnswer(card: MediaCard, choice: "ok" | "check") {
    setAnswers((prev) => ({ ...prev, [card.id]: choice }));
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="flex items-start gap-2">
        <div className="rounded-lg bg-primary/10 p-2">
          <ShieldQuestion className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Deepfake spotting gallery</h2>
          <p className="text-sm text-muted-foreground">
            Pick which items feel safe to re-share and which deserve more checking. The goal is not to be perfect—it is to slow down and ask a few grounding questions.
          </p>
        </div>
      </div>
      {copyError && (
        <p className="text-xs text-amber-600 bg-amber-500/10 border border-amber-500/30 rounded-md px-2 py-1">
          {copyError}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {CARDS.map((card) => {
          const choice = answers[card.id];
          const correct = choice ? isAnswerCautious(choice, card.reality) : null;
          return (
            <Card key={card.id} className="bg-background/80 flex flex-col">
              <CardHeader>
                <CardTitle className="text-base">{card.title}</CardTitle>
                <p className="text-xs text-muted-foreground">{card.summary}</p>
              </CardHeader>
              <CardContent className="flex-1 space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">
                    Clues you notice
                  </p>
                  <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-1">
                    {card.clues.map((clue) => (
                      <li key={clue}>{clue}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={choice === "ok" ? "secondary" : "outline"}
                    onClick={() => selectAnswer(card, "ok")}
                    aria-label="Seems okay to share"
                    className="gap-1.5"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Seems okay
                  </Button>
                  <Button
                    size="sm"
                    variant={choice === "check" ? "secondary" : "outline"}
                    onClick={() => selectAnswer(card, "check")}
                    aria-label="Needs more checking"
                    className="gap-1.5"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Needs more checking
                  </Button>
                </div>
                {choice && (
                  <div
                    className={cn(
                      "rounded-md border px-3 py-2 text-xs space-y-1",
                      correct
                        ? "border-green-500/40 bg-green-500/5 text-green-700"
                        : "border-amber-500/40 bg-amber-500/10 text-amber-700",
                    )}
                  >
                    <p className="font-semibold">
                      {correct
                        ? "Good instincts. Here is how to double-check."
                        : "Worth a closer look. Here is what to do next."}
                    </p>
                    <ul className="list-disc pl-4 space-y-1">
                      {card.followUps.map((next) => (
                        <li key={next}>{next}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="rounded-md border bg-muted/40 p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Patron questions to copy
                  </p>
                  <div className="rounded bg-background/70 p-2 text-xs whitespace-pre-wrap">
                    {card.patronQuestions.join("\n")}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => handleCopy(card)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === card.id ? "Copied" : "Copy questions"}
                  </Button>
                </div>
                {!choice && (
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Pick an answer above to reveal follow-up steps.
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
