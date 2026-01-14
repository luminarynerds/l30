"use client";

import { useState } from "react";
import { Brain, LineChart, ScatterChart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

type DemoKind = "classification" | "regression" | "clustering";

const DEMOS: Record<
  DemoKind,
  {
    title: string;
    subtitle: string;
    visualLabel: string;
    description: string;
    applications: string[];
    algorithms: string[];
  }
> = {
  classification: {
    title: "Classification",
    subtitle: "Sorting things into labeled groups.",
    visualLabel: "Two colors, many dots.",
    description:
      "The model learns from labeled examples, like spam vs not‑spam emails, and then guesses the label for new items.",
    applications: [
      "Spam vs not‑spam email",
      "Image recognition (cat vs dog)",
      "Triage of reference questions",
      "Basic medical risk flags (with human review)",
    ],
    algorithms: [
      "Logistic regression",
      "Decision trees",
      "Random forests",
      "Support vector machines",
    ],
  },
  regression: {
    title: "Regression",
    subtitle: "Predicting a number.",
    visualLabel: "A trend line through points.",
    description:
      "The model learns how inputs relate to a number, like predicting next month’s circulation from past data.",
    applications: [
      "Program attendance forecasts",
      "Circulation or footfall trends",
      "Basic budget projections",
      "Wait‑time estimates",
    ],
    algorithms: [
      "Linear regression",
      "Polynomial regression",
      "Ridge / Lasso",
      "Gradient boosting regressors",
    ],
  },
  clustering: {
    title: "Clustering",
    subtitle: "Grouping similar things.",
    visualLabel: "Little clouds of dots.",
    description:
      "The model is not given labels. It just groups items that look similar based on their features.",
    applications: [
      "Patron segment exploration",
      "Grouping similar titles",
      "Detecting unusual behavior patterns",
      "Rough topic clusters in documents",
    ],
    algorithms: ["K‑Means", "Hierarchical clustering", "DBSCAN", "Mean Shift"],
  },
};

function complexityLabel(value: number) {
  if (value < 30) return "Very simple model: may miss patterns.";
  if (value < 70) return "Balanced model: often a good starting point.";
  return "Very complex model: may chase noise and overfit.";
}

export function MLDemos() {
  const [kind, setKind] = useState<DemoKind>("classification");
  const [complexity, setComplexity] = useState(40);
  const [showDetails, setShowDetails] = useState(false);
  const config = DEMOS[kind];

  const icon =
    kind === "classification" ? (
      <ScatterChart className="h-5 w-5 text-primary" />
    ) : kind === "regression" ? (
      <LineChart className="h-5 w-5 text-primary" />
    ) : (
      <Brain className="h-5 w-5 text-primary" />
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["classification", "Classification"],
            ["regression", "Regression"],
            ["clustering", "Clustering"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setKind(id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              kind === id
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Visual side */}
        <Card className="bg-card/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              {icon}
              <span>{config.title}</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">{config.subtitle}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border bg-background/70 p-3">
              <p className="text-[11px] font-semibold text-muted-foreground mb-2">
                Visual sketch
              </p>
              <div className="h-28 rounded-md bg-gradient-to-br from-primary/10 via-background to-primary/5 flex items-center justify-center text-[11px] text-muted-foreground">
                {config.visualLabel}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{config.description}</p>
          </CardContent>
        </Card>

        {/* Interactive side */}
        <Card className="bg-card/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Play with model complexity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>How picky should the system be?</span>
                <span>{complexity}</span>
              </div>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[complexity]}
                onValueChange={([v]) => setComplexity(v)}
              />
              <p className="text-[11px] text-muted-foreground">
                {complexityLabel(complexity)}
              </p>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">
                What to watch for in a library setting
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Simple models can be easier to explain to staff and patrons.
                </li>
                <li>
                  Very complex models can look impressive but hide bias and
                  mistakes.
                </li>
                <li>
                  For anything high‑stakes (safety, legal, medical), a model
                  should only support, never decide.
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-2 text-xs">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="text-xs text-primary hover:underline"
        >
          {showDetails ? "Hide examples" : "Show examples and common uses"}
        </button>
        {showDetails && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-card/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Common applications</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  {config.applications.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card className="bg-card/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Popular algorithms</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  {config.algorithms.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
