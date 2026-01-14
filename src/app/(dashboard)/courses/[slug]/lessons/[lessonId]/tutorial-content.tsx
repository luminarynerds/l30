"use client";

import { useState } from "react";
import Image from "next/image";
import {
  CheckCircle,
  Circle,
  ChevronRight,
  ChevronLeft,
  PlayCircle,
  Lightbulb,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface TutorialStep {
  id?: string;
  title: string;
  instruction: string;
  hint?: string;
  image?: string;
  validation?: string;
}

interface TutorialContentProps {
  tutorialSteps: unknown;
  lessonId: string;
}

function parseTutorialSteps(steps: unknown): TutorialStep[] {
  if (!steps) return [];
  try {
    const parsed = Array.isArray(steps) ? steps : JSON.parse(String(steps));
    if (Array.isArray(parsed)) {
      return parsed.map((step, i) => ({
        id: step.id || `step-${i}`,
        title: step.title || `Step ${i + 1}`,
        instruction: step.instruction || step.content || "",
        hint: step.hint,
        image: step.image,
        validation: step.validation,
      }));
    }
  } catch {
    // Invalid format
  }
  return [];
}

export function TutorialContent({ tutorialSteps, lessonId }: TutorialContentProps) {
  const steps = parseTutorialSteps(tutorialSteps);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [showHint, setShowHint] = useState(false);

  if (steps.length === 0) {
    return (
      <div className="text-center py-12">
        <PlayCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Tutorial Coming Soon</h3>
        <p className="text-muted-foreground">
          This tutorial has not been set up yet. Mark this lesson complete to continue.
        </p>
      </div>
    );
  }

  const step = steps[currentStep];
  const isStepCompleted = completedSteps.has(currentStep);
  const allCompleted = completedSteps.size === steps.length;
  const progress = Math.round((completedSteps.size / steps.length) * 100);

  const handleMarkComplete = () => {
    setCompletedSteps((prev) => new Set([...prev, currentStep]));
    setShowHint(false);
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setShowHint(false);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setShowHint(false);
    }
  };

  const handleReset = () => {
    setCompletedSteps(new Set());
    setCurrentStep(0);
    setShowHint(false);
  };

  const handleGoToStep = (index: number) => {
    setCurrentStep(index);
    setShowHint(false);
  };

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PlayCircle className="h-5 w-5 text-primary" />
          <span className="font-medium">Tutorial Progress</span>
        </div>
        <span className="text-sm text-muted-foreground">
          {completedSteps.size} of {steps.length} steps completed ({progress}%)
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Step Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {steps.map((s, index) => {
          const isComplete = completedSteps.has(index);
          const isCurrent = index === currentStep;
          return (
            <button
              key={s.id || index}
              onClick={() => handleGoToStep(index)}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm transition-colors",
                isCurrent && "bg-primary text-primary-foreground",
                !isCurrent && isComplete && "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
                !isCurrent && !isComplete && "bg-muted hover:bg-muted/80"
              )}
            >
              {isComplete ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <Circle className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{s.title}</span>
              <span className="sm:hidden">{index + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Current Step Content */}
      <Card className={cn(isStepCompleted && "border-green-500/50")}>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm text-muted-foreground mb-1">
                Step {currentStep + 1} of {steps.length}
              </div>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                {step.title}
                {isStepCompleted && (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                )}
              </h3>
            </div>
          </div>

          {/* Step Image */}
          {step.image && (
            <div className="relative rounded-lg overflow-hidden border w-full h-80">
              <Image
                src={step.image}
                alt={step.title}
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          )}

          {/* Step Instruction */}
          <div className="prose prose-neutral dark:prose-invert max-w-none">
            <ReactMarkdown>{step.instruction}</ReactMarkdown>
          </div>

          {/* Hint Section */}
          {step.hint && (
            <div>
              {showHint ? (
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <div className="flex items-center gap-2 mb-2 text-amber-700 dark:text-amber-300">
                    <Lightbulb className="h-4 w-4" />
                    <span className="font-medium">Hint</span>
                  </div>
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    {step.hint}
                  </p>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHint(true)}
                  className="text-amber-600 hover:text-amber-700"
                >
                  <Lightbulb className="h-4 w-4 mr-2" />
                  Need a hint?
                </Button>
              )}
            </div>
          )}

          {/* Step Actions */}
          {!isStepCompleted && (
            <Button onClick={handleMarkComplete} className="w-full">
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark Step as Complete
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentStep === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Previous Step
        </Button>

        <div className="flex gap-2">
          {allCompleted && (
            <Button variant="outline" onClick={handleReset}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Start Over
            </Button>
          )}

          <Button
            onClick={handleNext}
            disabled={currentStep === steps.length - 1}
          >
            Next Step
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* Completion Message */}
      {allCompleted && (
        <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
          <CardContent className="p-6 text-center">
            <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
            <h3 className="text-lg font-semibold text-green-700 dark:text-green-300 mb-2">
              Tutorial Complete!
            </h3>
            <p className="text-green-600 dark:text-green-400">
              You&apos;ve completed all {steps.length} steps. Great work!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
