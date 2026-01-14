"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Code2, Compass, Flame, Sparkles, FolderKanban } from "lucide-react";
import { cn } from "@/lib/utils";

type LabId = "rag" | "hallucination" | "agent";

type OllamaStatus =
  | { state: "checking" }
  | { state: "online"; models: string[] }
  | { state: "offline"; message: string };

export default function LearningLabsPage() {
  const [activeLab, setActiveLab] = useState<LabId>("rag");
  const [status, setStatus] = useState<OllamaStatus>({ state: "checking" });

  useEffect(() => {
    let cancelled = false;
    async function checkHealth() {
      setStatus({ state: "checking" });
      try {
        const res = await fetch("/health");
        if (!res.ok) {
          if (!cancelled) {
            setStatus({
              state: "offline",
              message: "Ollama health check failed.",
            });
          }
          return;
        }
        const data = (await res.json()) as { ok?: boolean; models?: string[] };
        if (!cancelled) {
          if (data && data.ok) {
            setStatus({
              state: "online",
              models: Array.isArray(data.models) ? data.models : [],
            });
          } else {
            setStatus({
              state: "offline",
              message: "Ollama responded but is not ready.",
            });
          }
        }
      } catch {
        if (!cancelled) {
          setStatus({
            state: "offline",
            message: "Ollama not reachable (server not running?).",
          });
        }
      }
    }
    checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href="/sandbox"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Sandbox</span>
          </Link>
          <span>›</span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Learning Labs
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Learning Labs</h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Quick experiments that show how model behaviour changes when you
              add documents or ask for sources. Designed for short staff
              sessions and continuing education—not assessment.
            </p>
          </div>
          <OllamaStatusBadge status={status} />
        </div>
      </header>

      <section className="grid gap-3 md:grid-cols-3">
        <LabCard
          label="RAG vs No-RAG"
          description="Compare answers with and without your documents."
          icon={<Compass className="h-5 w-5 text-primary" />}
          active={activeLab === "rag"}
          onClick={() => setActiveLab("rag")}
        />
        <LabCard
          label="Hallucination Lab"
          description="See how answers change when the model must show sources."
          icon={<Flame className="h-5 w-5 text-amber-500" />}
          active={activeLab === "hallucination"}
          onClick={() => setActiveLab("hallucination")}
        />
        <LabCard
          label="Agent Simulator"
          description="Sketch how a simple agent might plan and act."
          icon={<Code2 className="h-5 w-5 text-muted-foreground" />}
          active={activeLab === "agent"}
          onClick={() => setActiveLab("agent")}
        />
      </section>

      <section>
        {activeLab === "rag" && <RagLab />}
        {activeLab === "hallucination" && <HallucinationLab />}
        {activeLab === "agent" && <AgentLabShell />}
      </section>

      <section className="mt-4">
        <div className="rounded-xl border bg-card/70 p-4 text-xs shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <FolderKanban className="h-4 w-4 text-primary" />
            <p className="text-sm font-medium">Try it as a full app</p>
          </div>
          <p className="text-muted-foreground">
            Want a bigger sandbox for practice? Open the{" "}
            <Link
              href="/projects/video-to-learning-app"
              className="underline underline-offset-2"
            >
              Video to Learning App
            </Link>{" "}
            or{" "}
            <Link
              href="/projects/custom-trading-card-creator"
              className="underline underline-offset-2"
            >
              Custom Trading Card Creator
            </Link>{" "}
            projects from the Projects area to explore end-to-end examples.
          </p>
        </div>
      </section>
    </div>
  );
}

function OllamaStatusBadge({ status }: { status: OllamaStatus }) {
  if (status.state === "checking") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[11px] text-primary">
        <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
        <span>Checking Ollama…</span>
      </div>
    );
  }
  if (status.state === "online") {
    const models = status.models || [];
    const summary =
      models.length === 0
        ? ""
        : `Models: ${models.slice(0, 3).join(", ")}${
            models.length > 3 ? "…" : ""
          }`;
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-400">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>Ollama is reachable.</span>
        {summary && (
          <span className="hidden sm:inline text-emerald-300/80">
            {summary}
          </span>
        )}
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/50 bg-amber-500/10 px-3 py-1 text-[11px] text-amber-400">
      <span className="h-2 w-2 rounded-full bg-amber-400" />
      <span>{status.message}</span>
    </div>
  );
}

function LabCard({
  label,
  description,
  icon,
  active,
  onClick,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-full flex-col items-start gap-2 rounded-xl border bg-card/70 p-4 text-left shadow-sm transition-all",
        active
          ? "border-primary/70 shadow-md shadow-primary/20"
          : "border-border hover:border-primary/40 hover:bg-card"
      )}
    >
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-background/80 p-2">{icon}</div>
        <h2 className="text-sm font-semibold">{label}</h2>
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </button>
  );
}

function RagLab() {
  const [model, setModel] = useState("llama3.1");
  const [temperature, setTemperature] = useState(0.3);
  const [topK, setTopK] = useState(3);
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const [passages, setPassages] = useState<
    Array<{ id: string; title: string; text: string }>
  >([]);
  const [answerNoRag, setAnswerNoRag] = useState("");
  const [answerWithRag, setAnswerWithRag] = useState("");
  const [citations, setCitations] = useState<
    Array<{ answer_sentence_index: number; passage_id: string }>
  >([]);

  const [groundingScore, setGroundingScore] = useState<number | null>(null);

  useEffect(() => {
    const container = document.getElementById("rag-grounding-chart");
    if (!container || typeof window === "undefined") {
      return;
    }
    if (groundingScore == null) {
      if ((window as any).Plotly && typeof (window as any).Plotly.purge === "function") {
        (window as any).Plotly.purge(container);
      }
      return;
    }
    if ((window as any).Plotly && typeof (window as any).Plotly.newPlot === "function") {
      (window as any).Plotly.newPlot(
        container,
        [
          {
            type: "bar",
            x: ["Grounded"],
            y: [groundingScore],
            marker: {
              color: groundingScore >= 60 ? "#3ccf7c" : "#ffb84f",
            },
            hovertemplate: "Grounded: %{y}%<extra></extra>",
          },
        ],
        {
          margin: { l: 40, r: 10, t: 10, b: 30 },
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: "rgba(0,0,0,0)",
          font: { color: "#f4f6ff", size: 11 },
          xaxis: {
            tickfont: { size: 11 },
            gridcolor: "rgba(41,53,81,0.4)",
          },
          yaxis: {
            range: [0, 100],
            tickfont: { size: 11 },
            gridcolor: "rgba(41,53,81,0.6)",
            title: "Percent of sentences",
            titlefont: { size: 11 },
          },
        },
        {
          displayModeBar: false,
          responsive: true,
        }
      );
    }
  }, [groundingScore]);

  function handleCitationClick(passageId: string) {
    const el = document.querySelector<HTMLElement>(
      `[data-passage-id="${CSS.escape(passageId)}"]`
    );
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("ring-2", "ring-primary", "ring-offset-2");
    setTimeout(() => {
      el.classList.remove("ring-2", "ring-primary", "ring-offset-2");
    }, 1200);
  }

  async function run() {
    if (!prompt.trim()) {
      setStatus("Please enter a prompt or question before running the lab.");
      return;
    }
    setRunning(true);
    setStatus("Running RAG query…");
    try {
      const res = await fetch("/api/rag/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model.trim() || "llama3.1",
          temperature,
          prompt: prompt.trim(),
          top_k: topK,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed with status ${res.status}`);
      }
      const data = await res.json();
      setPassages(data.passages || []);
      setAnswerNoRag(data.answer_no_rag || "");
      setAnswerWithRag(data.answer_with_rag || "");
      const rawCitations: Array<{
        answer_sentence_index: number;
        passage_id: string;
      }> = Array.isArray(data.citations) ? data.citations : [];
      setCitations(rawCitations);

      const sentences =
        typeof data.answer_with_rag === "string"
          ? data.answer_with_rag
              .split(/(?<=[.!?])\s+/)
              .map((s: string) => s.trim())
              .filter(Boolean)
          : [];
      if (sentences.length === 0) {
        setGroundingScore(null);
      } else {
        const uniqueSentenceIndices = new Set(
          rawCitations
            .map((c) => c.answer_sentence_index)
            .filter((i) => typeof i === "number")
        );
        const ratio = uniqueSentenceIndices.size / sentences.length;
        setGroundingScore(Math.round(Math.min(Math.max(ratio * 100, 0), 100)));
      }

      setStatus(
        "Done. Scroll to see passages, answers, and the grounding meter."
      );
    } catch (error) {
      setStatus(
        error instanceof Error
          ? `Error: ${error.message}`
          : "Something went wrong while calling /api/rag/query."
      );
    } finally {
      setRunning(false);
    }
  }

  function clearAll() {
    setPassages([]);
    setAnswerNoRag("");
    setAnswerWithRag("");
    setCitations([]);
    setGroundingScore(null);
    setStatus(null);
  }

  const sentences = answerWithRag
    ? answerWithRag
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const citationMap = new Map<number, Set<string>>();
  citations.forEach((c) => {
    if (typeof c.answer_sentence_index === "number" && c.passage_id) {
      const set = citationMap.get(c.answer_sentence_index) ?? new Set();
      set.add(c.passage_id);
      citationMap.set(c.answer_sentence_index, set);
    }
  });

  let meaningText = "When you run the lab, this section will explain the result.";
  if (sentences.length === 0) {
    meaningText =
      "No RAG answer was returned, so we cannot measure grounding yet. Try running the lab with a clear, focused question.";
  } else if (groundingScore != null) {
    if (groundingScore >= 70) {
      meaningText =
        "Most sentences in the RAG answer point back to a source. This is a good sign: the model is leaning on your documents instead of guessing. You should still skim the passages to see if they really match your question.";
    } else if (groundingScore >= 40) {
      meaningText =
        "Some sentences in the RAG answer have citations, but several do not. The model may be mixing grounded statements with extra guesses. For any important decision, read the cited passages and treat uncited lines with more care.";
    } else {
      meaningText =
        "Only a few sentences in the RAG answer show citations. The model may be relying more on its own training than on your documents. This is a warning sign that you should double-check the answer or ask a narrower question.";
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border bg-card/70 p-4 lg:p-6">
      <section className="space-y-2">
        <h2 className="text-base font-semibold">RAG vs No-RAG</h2>
        <p className="text-xs text-muted-foreground max-w-2xl">
          Compare how the model answers on its own versus when it must use your
          documents. Watch how sources change the tone and details.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What you&apos;ll learn</h3>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
          <li>AI answers are safer when it uses your documents.</li>
          <li>Seeing sources helps you trust or question the answer.</li>
          <li>
            If the answer isn&apos;t in the docs, the model should say so.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Controls</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="rag-model-input"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Model name
            </label>
            <input
              id="rag-model-input"
              className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="rag-temp-input"
              className="flex items-center justify-between text-[11px] font-medium text-muted-foreground"
            >
              <span>Temperature</span>
              <span>{temperature.toFixed(2)}</span>
            </label>
            <input
              id="rag-temp-input"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="rag-topk-input"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Top K (documents)
            </label>
            <select
              id="rag-topk-input"
              className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value, 10) || 3)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <label
            htmlFor="rag-prompt-input"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Prompt or goal
          </label>
          <textarea
            id="rag-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Ask a question your documents can help answer, like: "What is our policy for meeting room reservations?"'
            className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={run}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm disabled:opacity-60"
          >
            {running ? "Running…" : "Run RAG vs No-RAG"}
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/60 hover:text-foreground"
          >
            Clear results
          </button>
        </div>
        {status && (
          <p className="text-[11px] text-muted-foreground">{status}</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Retrieved passages</h3>
        <p className="text-[11px] text-muted-foreground">
          These are the passages the system pulled in to ground the answer.
        </p>
        <div className="space-y-2">
          {passages.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              No passages yet. Run the lab to see what comes back.
            </p>
          ) : (
            passages.map((p) => {
              const text = p.text || "";
              const short = text.slice(0, 300);
              const hasMore = text.length > 300;
              return (
                <article
                  key={p.id}
                  data-passage-id={p.id}
                  className="rounded-lg border border-border bg-background/60 p-3"
                >
                  <h4 className="text-xs font-semibold">{p.title}</h4>
                  <p className="text-[10px] text-muted-foreground mb-1">
                    {p.id}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {short}
                    {hasMore && <span className="opacity-80">…</span>}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Answers</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1 rounded-lg border border-border bg-background/60 p-3 text-xs">
            <p className="text-[11px] font-semibold text-muted-foreground">
              No-RAG answer
            </p>
            <p className="whitespace-pre-wrap text-muted-foreground">
              {answerNoRag ||
                "Run the lab to see how the model answers without using your documents."}
            </p>
          </div>
          <div className="space-y-1 rounded-lg border border-border bg-background/60 p-3 text-xs">
            <p className="text-[11px] font-semibold text-muted-foreground">
              With-RAG answer
            </p>
            <div className="whitespace-pre-wrap text-muted-foreground">
              {sentences.length === 0
                ? "Run the lab to see the answer that uses retrieved passages and shows which sentence ties to which source."
                : sentences.map((sentence, index) => {
                    const tags = citationMap.get(index);
                    return (
                      <span key={index} className="inline">
                        {sentence}
                        {tags &&
                          Array.from(tags).map((pid) => (
                            <button
                              key={pid}
                              type="button"
                              onClick={() => handleCitationClick(pid)}
                              className="ml-1 inline-flex items-center rounded-full border border-primary/60 bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary"
                            >
                              {pid}
                            </button>
                          ))}
                        {index < sentences.length - 1 && " "}
                      </span>
                    );
                  })}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Grounding meter</h3>
        <p className="text-[11px] text-muted-foreground">
          This meter shows how many sentences in the RAG answer have at least
          one citation.
        </p>
        <div className="grid gap-3 md:grid-cols-[auto,1fr] items-center">
          <div className="rounded-lg border border-border bg-background/60 px-3 py-2 text-center">
            <div className="text-lg font-semibold">
              {groundingScore == null ? "—" : `${groundingScore}%`}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Grounded sentences
            </div>
          </div>
          <div
            id="rag-grounding-chart"
            className="h-[130px] rounded-lg border border-border bg-background/60"
          />
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What this means</h3>
        <p className="text-xs text-muted-foreground">{meaningText}</p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Try this next</h3>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
          <li>
            After your first run, change the prompt to ask about a different
            policy and see if the sources change.
          </li>
          <li>
            Try a question you know is not covered in the documents and watch
            how the answer and citations behave.
          </li>
        </ul>
      </section>
    </div>
  );
}

function HallucinationLab() {
  const [model, setModel] = useState("llama3.1");
  const [temperature, setTemperature] = useState(0.3);
  const [question, setQuestion] = useState(
    "What are the meeting room rules for food and drink?"
  );
  const [status, setStatus] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const [freeAnswer, setFreeAnswer] = useState("");
  const [groundedAnswer, setGroundedAnswer] = useState("");
  const [citations, setCitations] = useState<
    Array<{ passage_id: string; quote: string }>
  >([]);
  const [verdict, setVerdict] = useState<{
    free_has_sources: boolean;
    grounded_has_sources: boolean;
  } | null>(null);

  useEffect(() => {
    const container = document.getElementById(
      "hallucination-truth-chart"
    ) as HTMLElement | null;
    if (!container || typeof window === "undefined") {
      return;
    }
    const freeHas = verdict?.free_has_sources ?? false;
    const groundedHas = verdict?.grounded_has_sources ?? false;
    if ((window as any).Plotly && typeof (window as any).Plotly.newPlot === "function") {
      (window as any).Plotly.newPlot(
        container,
        [
          {
            type: "bar",
            x: ["Free", "Grounded"],
            y: [freeHas ? 1 : 0, groundedHas ? 1 : 0],
            marker: {
              color: ["#ffb84f", "#3ccf7c"],
            },
            hovertemplate: "%{x}: %{y}<extra></extra>",
          },
        ],
        {
          margin: { l: 40, r: 10, t: 10, b: 30 },
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: "rgba(0,0,0,0)",
          font: { color: "#f4f6ff", size: 11 },
          xaxis: {
            tickfont: { size: 11 },
            gridcolor: "rgba(41,53,81,0.4)",
          },
          yaxis: {
            range: [0, 1],
            tickvals: [0, 1],
            ticktext: ["No", "Yes"],
            tickfont: { size: 11 },
            gridcolor: "rgba(41,53,81,0.6)",
            title: "Sources shown",
            titlefont: { size: 11 },
          },
        },
        {
          displayModeBar: false,
          responsive: true,
        }
      );
    }
  }, [verdict]);

  async function run() {
    if (!question.trim()) {
      setStatus("Please enter a question before running the lab.");
      return;
    }
    setRunning(true);
    setStatus("Running hallucination check…");
    try {
      const res = await fetch("/api/hallucination/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model.trim() || "llama3.1",
          temperature,
          question: question.trim(),
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed with status ${res.status}`);
      }
      const data = await res.json();
      const citations = Array.isArray(data.citations) ? data.citations : [];
      const groundedAvailable =
        typeof data.grounded_answer === "string" &&
        data.grounded_answer.trim() &&
        citations.length > 0;

      setFreeAnswer(data.free_answer || "");
      setGroundedAnswer(
        groundedAvailable
          ? data.grounded_answer
          : "Not in the documents. Ask staff or check the policy page."
      );
      setCitations(
        groundedAvailable
          ? citations
          : [
              {
                passage_id: "not-found",
                quote:
                  "Not in the documents. Ask staff or check the policy page.",
              },
            ]
      );
      setVerdict({
        free_has_sources: !!data?.verdict?.free_has_sources,
        grounded_has_sources: groundedAvailable
          ? !!data?.verdict?.grounded_has_sources
          : false,
      });

      if (!groundedAvailable) {
        setStatus(
          "The grounded answer did not find matching passages. Treat this as “not in the documents.”"
        );
      } else {
        setStatus(
          "Done. Compare both answers and check whether sources show up."
        );
      }
    } catch (error) {
      setStatus(
        error instanceof Error
          ? `Error: ${error.message}`
          : "Something went wrong while calling /api/hallucination/run."
      );
    } finally {
      setRunning(false);
    }
  }

  const freeHasSources = verdict?.free_has_sources ?? false;
  const groundedHasSources = verdict?.grounded_has_sources ?? false;

  let meaningText =
    "After you run the lab, compare both answers and look at the truth check. If the grounded answer shows real citations while the free answer does not, that is a sign that rules around sources can make replies more trustworthy and easier to challenge.";
  if (verdict) {
    if (!groundedHasSources && !freeHasSources) {
      meaningText =
        "Neither answer shows clear sources. This is a sign that the model may be guessing based on its training. For policy questions, staff or the official website should still be your source of truth.";
    } else if (!freeHasSources && groundedHasSources) {
      meaningText =
        "The free answer sounds confident but does not surface sources, while the grounded answer points to real passages. This shows how requiring citations can make it easier to trust, question, or correct what the model says.";
    } else if (freeHasSources && groundedHasSources) {
      meaningText =
        "Both answers surface sources, but the grounded version is still tuned to follow the documents more closely. For important questions, treat citations as a starting point and click through to read the full context.";
    } else if (freeHasSources && !groundedHasSources) {
      meaningText =
        "The free answer appears to have sources, but the grounded answer could not find matching passages. This is a warning sign that you should double-check which links or references are actually valid.";
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border bg-card/70 p-4 lg:p-6">
      <section className="space-y-2">
        <h2 className="text-base font-semibold">Hallucination Lab</h2>
        <p className="text-xs text-muted-foreground max-w-2xl">
          Compare a free‑style answer with an answer that must use your
          documents. See how “confident” text shifts once sources are required.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What you&apos;ll learn</h3>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
          <li>
            Answers without rules can sound sure even when they skip sources.
          </li>
          <li>
            Answers that must cite documents are easier to question and confirm.
          </li>
          <li>
            A missing citation is a clue to slow down and double‑check.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Controls</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="hallucination-model-input"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Model name
            </label>
            <input
              id="hallucination-model-input"
              className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="hallucination-temp-input"
              className="flex items-center justify-between text-[11px] font-medium text-muted-foreground"
            >
              <span>Temperature</span>
              <span>{temperature.toFixed(2)}</span>
            </label>
            <input
              id="hallucination-temp-input"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={temperature}
              onChange={(e) =>
                setTemperature(parseFloat(e.target.value) || 0.3)
              }
              className="w-full"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label
            htmlFor="hallucination-question-input"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Question
          </label>
          <textarea
            id="hallucination-question-input"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={run}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm disabled:opacity-60"
          >
            {running ? "Running…" : "Run Hallucination check"}
          </button>
        </div>
        {status && (
          <p className="text-[11px] text-muted-foreground">{status}</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Answers</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-border bg-background/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Answer (no rules)
              </p>
              <span className="inline-flex items-center rounded-full border border-amber-500/70 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-400">
                Confident doesn&apos;t mean correct
              </span>
            </div>
            <p className="whitespace-pre-wrap text-muted-foreground">
              {freeAnswer ||
                "Run the lab to see how the model answers without being asked to show its sources."}
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-border bg-background/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Answer (must cite docs)
              </p>
              <span className="inline-flex items-center rounded-full border border-emerald-500/70 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">
                Shows its sources
              </span>
            </div>
            <p className="whitespace-pre-wrap text-muted-foreground">
              {groundedAnswer ||
                "Run the lab to see the answer that must lean on your documents and show where its details came from."}
            </p>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Citations
              </p>
              <div className="space-y-1">
                {citations.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    When the grounded answer uses a passage, it will show up
                    here.
                  </p>
                ) : (
                  citations.map((c, idx) => (
                    <article
                      key={`${c.passage_id}-${idx}`}
                      className="rounded-md border border-border bg-background/80 px-2 py-1.5"
                    >
                      <p className="text-[10px] text-muted-foreground">
                        {c.passage_id}
                      </p>
                      <p className="text-[11px] text-foreground">
                        {c.quote || "(No quote provided.)"}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Truth check</h3>
        <p className="text-[11px] text-muted-foreground">
          This widget shows whether each mode actually surfaced sources you can
          inspect.
        </p>
        <div className="grid gap-3 md:grid-cols-[auto,auto,1.4fr] items-stretch">
          <div
            className={cn(
              "rounded-lg border px-3 py-2 text-xs",
              freeHasSources
                ? "border-emerald-500/80 bg-emerald-500/10 text-emerald-400"
                : "border-amber-500/80 bg-amber-500/10 text-amber-400"
            )}
          >
            <p className="text-[11px] text-muted-foreground">Free mode</p>
            <p className="text-sm font-semibold">
              Sources shown: {freeHasSources ? "Yes" : "No"}
            </p>
          </div>
          <div
            className={cn(
              "rounded-lg border px-3 py-2 text-xs",
              groundedHasSources
                ? "border-emerald-500/80 bg-emerald-500/10 text-emerald-400"
                : "border-amber-500/80 bg-amber-500/10 text-amber-400"
            )}
          >
            <p className="text-[11px] text-muted-foreground">Grounded mode</p>
            <p className="text-sm font-semibold">
              Sources shown: {groundedHasSources ? "Yes" : "No"}
            </p>
          </div>
          <div
            id="hallucination-truth-chart"
            className="h-[140px] rounded-lg border border-border bg-background/60"
          />
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What this means</h3>
        <p className="text-xs text-muted-foreground">{meaningText}</p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Try this next</h3>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
          <li>
            Ask about a policy you know is posted on your website and see
            whether the grounded answer points back to it.
          </li>
          <li>
            Ask a question you know is not in your documents and watch how each
            answer handles “I don&apos;t know.”
          </li>
        </ul>
      </section>
    </div>
  );
}

function AgentLabShell() {
  const [temperature, setTemperature] = useState(0.4);

  return (
    <div className="space-y-6 rounded-2xl border bg-card/70 p-4 lg:p-6">
      <section className="space-y-2">
        <h2 className="text-base font-semibold">Agent Simulator</h2>
        <p className="text-xs text-muted-foreground max-w-2xl">
          This lab helps you think about simple agent loops: set a goal, break
          it into steps, act, and check the result. It sketches the shape of an
          agent without running one for real.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What you&apos;ll learn</h3>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
          <li>Agents work by repeating small steps toward a goal.</li>
          <li>Clear goals and limits keep agents from wandering.</li>
          <li>People still decide when an agent should stop.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Controls</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">
              Model name
            </label>
            <input
              className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
              defaultValue="llama3.1"
            />
          </div>
          <div className="space-y-1">
            <label className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>Temperature</span>
              <span>{temperature.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={temperature}
              onChange={(e) =>
                setTemperature(parseFloat(e.target.value) || 0.4)
              }
              className="w-full"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">
            Goal
          </label>
          <textarea
            rows={3}
            placeholder='Example: "Draft a simple plan to promote our new teen program."'
            className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs"
          />
        </div>
        <p className="text-[11px] text-muted-foreground">
          This lab is a planning sketch only. It does not call the backend yet,
          so you can safely explore agent ideas without sending data.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What this means</h3>
        <p className="text-xs text-muted-foreground">
          Agents can save time by handling routine steps, but they still need
          clear guardrails. You choose what tools they can use, what data they
          may touch, and when they must hand control back to a person.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Try this next</h3>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
          <li>
            Write one of your own work tasks as a step-by-step checklist and
            mark which steps an agent could help with.
          </li>
          <li>
            List the risks if an agent made a wrong choice at each step, then
            think about how to prevent or catch those mistakes.
          </li>
        </ul>
      </section>
    </div>
  );
}
