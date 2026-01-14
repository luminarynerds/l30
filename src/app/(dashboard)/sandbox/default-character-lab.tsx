"use client";

import { ExternalLink } from "lucide-react";

export function DefaultCharacterLab() {
  return (
    <div className="space-y-4 rounded-xl border bg-card/60 p-4 lg:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">
          Default Character Test (Local Ollama)
        </h2>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Explore who shows up when you do not specify a character&apos;s
          identity, and how often that character gets to be the expert. This
          lab talks to a local Ollama setup via the small tool below.
        </p>
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <ExternalLink className="h-3.5 w-3.5" />
          Tip: make sure your local service exposing{" "}
          <code className="px-1 py-0.5 rounded bg-muted text-[11px]">
            /health
          </code>{" "}
          and{" "}
          <code className="px-1 py-0.5 rounded bg-muted text-[11px]">
            /run
          </code>{" "}
          is running before you start.
        </p>
      </div>

      <div className="w-full border rounded-lg overflow-hidden bg-background">
        <iframe
          src="/sandbox/default-character-test.html"
          title="Default Character Test"
          className="w-full min-h-[800px] border-0"
        />
      </div>
    </div>
  );
}

