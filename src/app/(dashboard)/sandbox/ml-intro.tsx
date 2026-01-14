"use client";

import { Brain, LineChart, Layers } from "lucide-react";

const STEPS = [
  {
    icon: Brain,
    title: "1. Data, not magic",
    body: "Models learn from piles of examples: past questions, short descriptions, labeled forms. They do not think – they just learn patterns from the data we feed in.",
  },
  {
    icon: Layers,
    title: "2. Learning a pattern",
    body: "During training, the system guesses an answer, compares it to the real answer, and nudges itself to do better next time.",
  },
  {
    icon: LineChart,
    title: "3. Using it on new questions",
    body: "Once trained, the model sees new inputs and predicts an answer. If the new situation looks like the training data, it often does well. When things are very different – or the training data was biased – it can go badly wrong.",
  },
];

const EXAMPLES = [
  {
    label: "Spam vs not‑spam email",
    details:
      "Inputs: subject lines and body text. Labels: spam / not spam. Risk: hiding real messages, or letting scams through. A human should still spot‑check.",
  },
  {
    label: "Triage of reference questions",
    details:
      "Inputs: short descriptions of what patrons ask. Labels: quick answer at desk, needs longer appointment, refer to legal or medical expert. Risk: models must not make final calls on legal, medical, or immigration issues.",
  },
  {
    label: "Accessibility‑friendly summaries",
    details:
      "Inputs: long policy texts. Outputs: short, plain‑language summaries. Risk: oversimplifying or removing important warnings. The model supports humans; it does not replace them.",
  },
];

export function MLIntro() {
  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <Brain className="h-5 w-5 text-primary" />
          </div>
          <h2 className="font-semibold text-lg">Machine Learning, in Plain Terms</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Think of this as the engine block under the hood. We give the system many examples, it learns a pattern, and then
          it guesses for new cases. No magic, just pattern‑matching on a lot of data.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {STEPS.map((step) => (
          <div
            key={step.title}
            className="rounded-lg border bg-background/70 p-3 flex flex-col gap-2"
          >
            <step.icon className="h-5 w-5 text-primary" />
            <p className="text-sm font-medium">{step.title}</p>
            <p className="text-xs text-muted-foreground">{step.body}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Library‑flavored examples</p>
        <p className="text-xs text-muted-foreground">
          These are the kinds of problems people use ML for. They are tempting and risky.
          They are best used as helpers, not as final decision‑makers.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          {EXAMPLES.map((ex) => (
            <div
              key={ex.label}
              className="rounded-lg border bg-background/70 p-3 space-y-1"
            >
              <p className="text-xs font-semibold">{ex.label}</p>
              <p className="text-xs text-muted-foreground">{ex.details}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
