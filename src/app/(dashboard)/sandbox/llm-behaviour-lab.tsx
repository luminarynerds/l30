"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LLMSandbox } from "./llm-sandbox";

export function LLMBehaviourLab() {
  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <h2 className="font-semibold text-lg">Advanced LLM Lab</h2>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            This view is for facilitators and folks who enjoy peeking under the
            hood. You can toggle which examples are “in training” and compare
            how the AI behaves with different tiny datasets.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={scrollToTop}>
          Back to top
        </Button>
      </div>

      <LLMSandbox />
    </div>
  );
}

