"use client";

import { useState } from "react";

import type { ProjectConfig } from "@/lib/projects";

interface TimeboxedProjectPlansProps {
  projects: ProjectConfig[];
}

const DURATION_OPTIONS = [
  { value: 60, label: "60 minutes" },
  { value: 90, label: "90 minutes" },
  { value: 120, label: "120 minutes" },
];

const RECOMMENDED_COUNT: Record<number, number> = {
  60: 1,
  90: 2,
  120: 3,
};

export function TimeboxedProjectPlans({
  projects,
}: TimeboxedProjectPlansProps) {
  const [duration, setDuration] = useState<number>(90);

  const recommendedCount =
    RECOMMENDED_COUNT[duration] ?? Math.min(2, projects.length);
  const highlightedIds = new Set(
    projects.slice(0, recommendedCount).map((p) => p.id),
  );

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Project session plans</h2>
          <p className="text-xs text-muted-foreground">
            Choose a timebox; highlighted projects fit comfortably into that
            window alongside a short Lab demo.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="workshop-duration" className="text-muted-foreground">
            Timebox
          </label>
          <select
            id="workshop-duration"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="rounded-md border bg-background px-2 py-1 text-xs"
          >
            {DURATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4 text-xs">
        {projects.map((project) => {
          const isHighlighted = highlightedIds.has(project.id);
          return (
            <article
              key={project.id}
              className={`border-b pb-3 last:border-none ${
                isHighlighted ? "border-primary/60 bg-primary/5 rounded-md px-2" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{project.metadata.name}</h3>
                {isHighlighted && (
                  <span className="text-[11px] font-medium text-primary">
                    Recommended for this timebox
                  </span>
                )}
              </div>
              {project.metadata.audience && (
                <p className="text-muted-foreground">
                  <span className="font-medium">Audience: </span>
                  {project.metadata.audience}
                </p>
              )}
              {typeof project.metadata.sessionLengthMinutes === "number" && (
                <p className="text-muted-foreground">
                  <span className="font-medium">Session length: </span>
                  {project.metadata.sessionLengthMinutes} minutes
                </p>
              )}
              {project.metadata.learningGoals &&
                project.metadata.learningGoals.length > 0 && (
                  <div className="mt-1">
                    <p className="font-medium">Learning goals</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {project.metadata.learningGoals.map((goal) => (
                        <li key={goal}>{goal}</li>
                      ))}
                    </ul>
                  </div>
                )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

