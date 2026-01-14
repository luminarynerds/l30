import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LearningLabsPage from "../page";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("LearningLabsPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // Default health check mock
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, models: ["llama3.1"] }),
    } as any);
    // Ensure Plotly does not blow up tests
    (globalThis as any).Plotly = undefined;
  });

  it("shows RAG lab by default", async () => {
    render(<LearningLabsPage />);

    expect(
      screen.getByRole("heading", { name: /learning labs/i }),
    ).toBeInTheDocument();

    // RAG section explanatory text
    expect(
      await screen.findByText(/compare how the model answers on its own/i),
    ).toBeInTheDocument();
  });

  it("switches to Hallucination Lab when card is clicked", async () => {
    render(<LearningLabsPage />);

    const hallucinationCard = screen.getByRole("button", {
      name: /hallucination lab/i,
    });
    fireEvent.click(hallucinationCard);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /run hallucination check/i }),
      ).toBeInTheDocument();
    });
  });

  it("runs RAG lab and renders answers and citations", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    // First call: /health
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true, models: ["llama3.1"] }),
    } as any);

    // Second call: /api/rag/query
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        passages: [
          {
            id: "doc1#p3",
            title: "Meeting Room Policy",
            text: "Food is allowed in meeting rooms with lids and light snacks.",
          },
        ],
        answer_no_rag: "Free answer about meeting rooms.",
        answer_with_rag:
          "Rooms can allow food if you follow the posted rules.",
        citations: [
          { answer_sentence_index: 0, passage_id: "doc1#p3" },
        ],
      }),
    } as any);

    render(<LearningLabsPage />);

    const prompt = await screen.findByLabelText(/prompt or goal/i);
    fireEvent.change(prompt, {
      target: { value: "What are the meeting room rules for food?" },
    });

    const runButton = screen.getByRole("button", {
      name: /run rag vs no-rag/i,
    });
    fireEvent.click(runButton);

    await waitFor(() => {
      expect(
        screen.getByText(/free answer about meeting rooms\./i),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(/rooms can allow food if you follow the posted rules/i),
    ).toBeInTheDocument();

    // Citation tag with passage id is rendered
    expect(screen.getByRole("button", { name: /doc1#p3/i })).toBeInTheDocument();
  });

  it("shows fallback message when grounded answer or citations are missing in Hallucination Lab", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    // /health
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true, models: ["llama3.1"] }),
    } as any);

    // /api/hallucination/run
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        free_answer: "Free answer without checking documents.",
        grounded_answer: "",
        citations: [],
        verdict: {
          free_has_sources: false,
          grounded_has_sources: false,
        },
      }),
    } as any);

    render(<LearningLabsPage />);

    const hallucinationCard = screen.getByRole("button", {
      name: /hallucination lab/i,
    });
    fireEvent.click(hallucinationCard);

    const runButton = await screen.findByRole("button", {
      name: /run hallucination check/i,
    });
    fireEvent.click(runButton);

    await waitFor(() => {
      expect(
        screen.getAllByText(
          /not in the documents\. ask staff or check the policy page\./i,
        ).length,
      ).toBeGreaterThan(0);
    });
  });
});

