"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LabCardProps {
  name: string;
  description: string;
  icon: ReactNode;
  className?: string;
}

export function LabCard({
  name,
  description,
  icon,
  className,
}: LabCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-4 hover:bg-card/80 transition-colors cursor-pointer group",
        className
      )}
    >
      <div className="flex gap-3">
        <div className="h-10 w-10 flex-shrink-0 flex items-center justify-center text-muted-foreground group-hover:text-foreground transition-colors">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm leading-tight group-hover:text-foreground transition-colors">
            {name}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
