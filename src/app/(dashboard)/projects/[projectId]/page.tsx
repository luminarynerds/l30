import Link from "next/link";
import { notFound } from "next/navigation";
import { FolderKanban, ArrowLeft, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getProjectById } from "@/lib/projects";
import { SessionPlanCopyButton } from "../session-plan-copy-button";
import { ProjectFrame } from "../project-frame";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);

  if (!project) {
    notFound();
  }

  const defaultPort = project.metadata.devPort ?? 5173;
  const embeddedSrc =
    project.metadata.frameUrl ?? `http://localhost:${defaultPort}`;

  const lines: string[] = [];
  lines.push(`Session: ${project.metadata.name}`);
  if (project.metadata.audience) {
    lines.push(`Audience: ${project.metadata.audience}`);
  }
  if (typeof project.metadata.sessionLengthMinutes === "number") {
    lines.push(`Session length: ${project.metadata.sessionLengthMinutes} minutes`);
  }
  if (project.metadata.learningGoals && project.metadata.learningGoals.length > 0) {
    lines.push("");
    lines.push("Learning goals:");
    for (const goal of project.metadata.learningGoals) {
      lines.push(`- ${goal}`);
    }
  }
  const sessionPlanText = lines.join("\n");

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Projects</span>
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-2">
                <FolderKanban className="h-5 w-5 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">
                {project.metadata.name}
              </h1>
            </div>
            <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
              {project.metadata.description}
            </p>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)]">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card/70 p-4 shadow-sm">
            <h2 className="mb-2 text-sm font-semibold">How to run locally</h2>
            <p className="mb-2 text-xs text-muted-foreground">
              This project is a standalone Vite app that lives in your LibLearn
              repo. If you or your tech lead are comfortable with a terminal,
              you can run it directly:
            </p>
            <code className="block rounded-md bg-muted px-3 py-2 text-[11px]">
              cd {project.folder} &amp;&amp; npm install &amp;&amp; npm run dev
            </code>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Start the dev server in your terminal, then launch the app in a
              browser tab. If a preview is embedded below, you can also use
              that in sessions without touching the terminal.
            </p>
            <div className="mt-3">
              <a href={embeddedSrc} target="_blank" rel="noreferrer">
                <Button size="sm" className="gap-1">
                  Launch app
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </a>
            </div>
            <ProjectFrame src={embeddedSrc} title={project.metadata.name} />
          </div>

          <div className="rounded-xl border bg-card/70 p-4 shadow-sm">
            <h2 className="mb-2 text-sm font-semibold">Where it lives</h2>
            <p className="mb-2 text-xs text-muted-foreground">
              Project folder inside this repo:
            </p>
            <code className="block rounded-md bg-muted px-3 py-2 text-[11px]">
              {project.folder}
            </code>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Use this as a sandbox to try new interaction patterns or share
              live coding examples without touching the main LibLearn app.
            </p>
          </div>
        </div>

        <aside className="space-y-4">
          {(project.metadata.audience ||
            project.metadata.sessionLengthMinutes ||
            (project.metadata.learningGoals &&
              project.metadata.learningGoals.length > 0)) && (
            <div className="rounded-xl border bg-card/70 p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Session fit</h2>
                {sessionPlanText && (
                  <SessionPlanCopyButton text={sessionPlanText} />
                )}
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                {project.metadata.audience && (
                  <p>
                    <span className="font-medium text-foreground">
                      Audience:{" "}
                    </span>
                    {project.metadata.audience}
                  </p>
                )}
                {typeof project.metadata.sessionLengthMinutes === "number" && (
                  <p>
                    <span className="font-medium text-foreground">
                      Session length:{" "}
                    </span>
                    {project.metadata.sessionLengthMinutes} minutes
                  </p>
                )}
                {project.metadata.learningGoals &&
                  project.metadata.learningGoals.length > 0 && (
                    <div>
                      <p className="font-medium text-foreground">
                        Learning goals
                      </p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5">
                        {project.metadata.learningGoals.map((goal) => (
                          <li key={goal}>{goal}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            </div>
          )}

          <div className="rounded-xl border bg-card/70 p-4 shadow-sm">
            <h2 className="mb-2 text-sm font-semibold">Suggested use</h2>
            <p className="text-xs text-muted-foreground">
              Bring this project into staff training sessions as a live demo,
              or tinker with the code while keeping your core LibLearn dashboard
              stable. Because it&apos;s a separate app, you can be bold here
              without breaking anything learners see.
            </p>
          </div>

          <div className="rounded-xl border bg-card/70 p-4 shadow-sm text-xs text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground">
              Want to extend it?
            </p>
            <p className="mb-2">
              You can safely refactor, add new components, or integrate other
              APIs inside this project folder. If something breaks, just stop
              the dev server and restart after fixing the code.
            </p>
            <p className="inline-flex items-center gap-1 text-[11px]">
              <ExternalLink className="h-3 w-3" />
              Open the folder in your editor to get started.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}
