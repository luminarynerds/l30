"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Circle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markLessonComplete, markLessonIncomplete } from "@/app/actions/progress";

interface MarkCompleteButtonProps {
  lessonId: string;
  isCompleted: boolean;
}

export function MarkCompleteButton({ lessonId, isCompleted }: MarkCompleteButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  async function handleToggle() {
    setIsLoading(true);
    try {
      if (isCompleted) {
        await markLessonIncomplete(lessonId);
      } else {
        await markLessonComplete(lessonId);
      }
      router.refresh();
    } catch (error) {
      console.error("Failed to update progress:", error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Button
      variant={isCompleted ? "outline" : "default"}
      onClick={handleToggle}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : isCompleted ? (
        <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
      ) : (
        <Circle className="h-4 w-4 mr-2" />
      )}
      {isCompleted ? "Completed" : "Mark Complete"}
    </Button>
  );
}
