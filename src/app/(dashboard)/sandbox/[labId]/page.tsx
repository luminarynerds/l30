import { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LLMDataFlow } from "../llm-data-flow";
import { PromptMakeoverLab } from "../prompt-makeover-lab";
import { RedFlagHighlighter } from "../red-flag-highlighter";
import { DeepfakeSpottingGallery } from "../deepfake-spotting-gallery";
import { PatronTalkCoach } from "../patron-talk-coach";
import { LLMBehaviourLab } from "../llm-behaviour-lab";
import { DefaultCharacterLab } from "../default-character-lab";
import { SandboxShell } from "../sandbox-shell";

interface LabPageProps {
  params: Promise<{
    labId: string;
  }>;
}

const LAB_METADATA: Record<
  string,
  { title: string; description: string; component: React.ReactNode }
> = {
  "data-flow": {
    title: "See how examples shape AI answers",
    description:
      "Experiment with how different training examples change AI responses.",
    component: <LLMDataFlow />,
  },
  "prompt-makeover": {
    title: "Prompt Makeover",
    description: "Practice rewriting vague or risky prompts into safer ones.",
    component: <PromptMakeoverLab />,
  },
  "spot-risky-details": {
    title: "Spot Risky Details",
    description: "Notice private information patrons might share with AI.",
    component: <RedFlagHighlighter />,
  },
  "deepfake-spotting": {
    title: "Deepfake Spotting",
    description: "Learn to slow down and ask grounding questions.",
    component: <DeepfakeSpottingGallery />,
  },
  "patron-talk": {
    title: "Patron Talk Coach",
    description: "Practice what to say to patrons in common AI conversations.",
    component: <PatronTalkCoach />,
  },
  "llm-lab": {
    title: "Default Character Test",
    description:
      "See how a local model fills in the blanks and who it treats as the expert.",
    component: <DefaultCharacterLab />,
  },
  "tiny-website": {
    title: "Tiny Website Sandbox",
    description: "Change code and watch the preview update.",
    component: <SandboxShell />,
  },
};

export async function generateMetadata({
  params,
}: LabPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const lab = LAB_METADATA[resolvedParams.labId];

  return {
    title: lab
      ? `${lab.title} | Sandbox | LibLearn`
      : "Lab | Sandbox | LibLearn",
    description: lab?.description || "Explore AI literacy experiments.",
  };
}

export default async function LabPage({ params }: LabPageProps) {
  const resolvedParams = await params;
  const lab = LAB_METADATA[resolvedParams.labId];

  if (!lab) {
    return (
      <div className="space-y-4">
        <Link
          href="/sandbox"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sandbox
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-900">Lab not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/sandbox"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Sandbox
      </Link>

      <div className="space-y-3">
        <h1 className="text-2xl font-bold">{lab.title}</h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          {lab.description}
        </p>
      </div>

      <div>{lab.component}</div>
    </div>
  );
}
