"use client";

import { Button } from "@/components/ui/button";
import { enrollInLearningPath } from "@/app/actions/learning-paths";
import { useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

interface Props {
  pathId: string;
  enrolled: boolean;
}

export function EnrollButton({ pathId, enrolled }: Props) {
  const [isPending, startTransition] = useTransition();

  if (enrolled) {
    return (
      <Button variant="secondary" disabled>
        <CheckCircle2 className="h-4 w-4 mr-2" />
        Enrolled
      </Button>
    );
  }

  const handleEnroll = () => {
    startTransition(async () => {
      await enrollInLearningPath(pathId);
    });
  };

  return (
    <Button onClick={handleEnroll} disabled={isPending}>
      {isPending ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : null}
      Start Learning Path
    </Button>
  );
}
