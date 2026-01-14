"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  AlertTriangle,
  Eye,
  MessageCircle,
  Zap,
  Code,
} from "lucide-react";
import { LLMDataFlow } from "./llm-data-flow";
import { LabCard } from "./lab-card";

export function SandboxBody() {
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="space-y-8">
      {/* Simplified header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Sandbox</h1>
        <p className="text-muted-foreground text-sm max-w-2xl">
          A place to try one low-stakes experiment at a time—break things, reload, and learn with no grades or scores.
        </p>
      </div>

      {/* Featured lab */}
      <section className="space-y-3">
        <p className="text-sm text-muted-foreground">
          See how examples shape AI answers
        </p>
        <LLMDataFlow />
      </section>

      {/* Toggle for more labs */}
      <button
        onClick={() => setShowMore(!showMore)}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        aria-expanded={showMore}
      >
        {showMore ? (
          <ChevronDown className="h-4 w-4" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
        Want to try something else?
      </button>

      {/* Card grid for other labs */}
      {showMore && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/sandbox/prompt-makeover" className="no-underline">
            <LabCard
              name="Prompt Makeover"
              description="Rewrite a vague prompt into something clearer."
              icon={<Edit3 className="h-5 w-5" />}
            />
          </Link>

          <Link href="/sandbox/spot-risky-details" className="no-underline">
            <LabCard
              name="Spot Risky Details"
              description="Notice private info patrons might share with AI."
              icon={<AlertTriangle className="h-5 w-5" />}
            />
          </Link>

          <Link href="/sandbox/deepfake-spotting" className="no-underline">
            <LabCard
              name="Deepfake Spotting"
              description="Slow down and ask grounding questions."
              icon={<Eye className="h-5 w-5" />}
            />
          </Link>

          <Link href="/sandbox/patron-talk" className="no-underline">
            <LabCard
              name="Patron Talk Coach"
              description="Practice what to say in AI conversations."
              icon={<MessageCircle className="h-5 w-5" />}
            />
          </Link>

          <Link href="/sandbox/llm-lab" className="no-underline">
            <LabCard
              name="Default Character Test"
              description="See who shows up as the model’s default expert."
              icon={<Zap className="h-5 w-5" />}
            />
          </Link>

          <Link href="/sandbox/tiny-website" className="no-underline">
            <LabCard
              name="Tiny Website Sandbox"
              description="Change code and watch the preview update."
              icon={<Code className="h-5 w-5" />}
            />
          </Link>
        </div>
      )}
    </div>
  );
}
