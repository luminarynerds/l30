import Link from "next/link";
import { ArrowRight, BookOpen, Code2, Sparkles, FolderKanban, ListChecks } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getAllProjects } from "@/lib/projects";

export default function WorkshopPage() {
  const projects = getAllProjects();

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Workshop Mode
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Staff workshop hub</h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Use this view when you&apos;re running trainings. It puts Labs and
              Projects up front so you can move between discussion, demos, and
              hands-on time without digging through the full dashboard.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Link href="/workshop/agenda">
              <Button variant="outline" size="sm" className="gap-1">
                <ListChecks className="h-3.5 w-3.5" />
                Open agenda / print view
              </Button>
            </Link>
            <p className="text-[11px] text-muted-foreground">
              Optimised for screen sharing and handouts.
            </p>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Code2 className="h-4 w-4 text-primary" />
              Learning Labs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>
              Quick experiments that show how models behave when you add
              documents or demand sources. Good for short staff demos.
            </p>
            <Link href="/learning-labs">
              <Button size="sm" className="mt-2 gap-1">
                Open Learning Labs
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <BookOpen className="h-4 w-4 text-primary" />
              AI Literacy course
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>
              The full evidence-based AI literacy pathway. Use it for deeper
              sessions or to assign follow-up self-study.
            </p>
            <Link href="/courses/ai-literacy-libraries">
              <Button size="sm" className="mt-2 gap-1">
                Open course
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-primary" />
            Projects
          </h2>
          <Link href="/projects" className="text-[11px] text-primary underline underline-offset-2">
            View all project details
          </Link>
        </div>
        {projects.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Drop a project folder with a <code>metadata.json</code> file into
            the repo root to see it here.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="rounded-lg border bg-card/70 p-3 text-xs hover:bg-muted/40 transition-colors"
              >
                <p className="font-semibold line-clamp-2">
                  {project.metadata.name}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-3">
                  {project.metadata.description}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
