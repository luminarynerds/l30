import { Sparkles, FolderKanban } from "lucide-react";

import { getAllProjects } from "@/lib/projects";
import { PrintButton } from "./print-button";
import { TimeboxedProjectPlans } from "./timeboxed-project-plans";

export default function WorkshopAgendaPage() {
  const projects = getAllProjects();

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="space-y-2 border-b pb-4 print:border-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>LibLearn – Workshop agenda</span>
          </div>
          <PrintButton />
        </div>
        <h1 className="text-xl font-semibold">
          Staff workshop: AI literacy & hands-on labs
        </h1>
        <p className="text-xs text-muted-foreground">
          Use this as a handout or facilitator guide. It pulls in session plans
          from your Projects so you don&apos;t have to retype them.
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Suggested flow</h2>
        <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
          <li>Warm-up: quick check-in about AI tools showing up at the desk.</li>
          <li>
            Short framing: why the library cares about AI literacy (10–15
            minutes).
          </li>
          <li>
            One Learning Lab demo (RAG vs No-RAG or Hallucination Lab) with live
            Q&amp;A.
          </li>
          <li>Hands-on time with 1–2 Projects below.</li>
          <li>Group debrief and next steps for your branch or system.</li>
        </ol>
      </section>

      {projects.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-primary" />
            Project session plans
          </h2>
          <TimeboxedProjectPlans projects={projects} />
        </section>
      )}
    </div>
  );
}
