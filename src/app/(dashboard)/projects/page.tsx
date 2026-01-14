import Link from "next/link";
import { FolderKanban, Sparkles } from "lucide-react";

import { getAllProjects } from "@/lib/projects";

export default function ProjectsPage() {
  const projects = getAllProjects();

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <span>Dashboard</span>
          </Link>
          <span>›</span>
          <span className="inline-flex items-center gap-1">
            <FolderKanban className="h-3.5 w-3.5 text-primary" />
            Projects
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Projects</h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Quick access to custom experiments you&apos;ve dropped into this
              LibLearn workspace. Each tile links to the local folder and shows
              how to run it on your machine.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] text-primary">
            <Sparkles className="h-3 w-3" />
            <span>Local-only prototypes</span>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {projects.map((project) => (
          <Link
            href={`/projects/${project.id}`}
            key={project.id}
            className="flex h-full flex-col justify-between rounded-xl border bg-card/70 p-4 shadow-sm transition-colors hover:border-primary/40 hover:bg-card"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-background/80 p-2">
                  <FolderKanban className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-sm font-semibold">
                  {project.metadata.name}
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                {project.metadata.description}
              </p>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div>
                <p className="mb-1 font-medium text-muted-foreground">
                  Local dev command
                </p>
                <code className="block rounded-md bg-muted px-2 py-1 text-[11px]">
                  cd {project.folder} &amp;&amp; npm install &amp;&amp; npm run
                  dev
                </code>
              </div>
              <p className="text-[11px] text-muted-foreground">
                These run as separate Vite apps in this repo. Use them as
                hands-on examples during staff training or while exploring AI
                patterns.
              </p>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
