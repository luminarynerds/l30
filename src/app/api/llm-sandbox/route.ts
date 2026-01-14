import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { callLocalLLM, hasLocalLLM } from "@/lib/local-llm";

const SYSTEM_PROMPT = `You are helping library staff explore how training examples can shape an LLM's tone and safety habits.

You are not actually training a model. Instead, you are simulating two views:
- Base model: how a general model might respond without being guided by the examples.
- Trained view: how a model might respond if it had been fine-tuned on the tiny dataset below, leaning into its tone and safety cues.

Keep language plain, concrete, and friendly. Assume many learners are neurodivergent and may prefer direct, low-jargon explanations.`;

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0] ||
    req.headers.get("x-real-ip") ||
    "anonymous";

  const { success, remaining, resetIn } = rateLimit(ip, {
    windowMs: 60000,
    maxRequests: 30,
  });

  if (!success) {
    return NextResponse.json(
      {
        message:
          "Too many requests to the LLM sandbox. Please wait a few seconds and try again.",
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Remaining": String(remaining),
          "X-RateLimit-Reset": String(Math.ceil(resetIn / 1000)),
        },
      }
    );
  }

  try {
    const body = await req.json();
    const {
      mode,
      datasetSummary,
      messages = [],
    }: {
      mode: "base" | "trained";
      datasetSummary: string;
      messages: Array<{
        role: "assistant" | "user" | "system";
        content: string;
      }>;
    } = body;

    const openaiKey = process.env.OPENAI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    const baseContext = `Tiny dataset (examples the learner selected):

${datasetSummary || "(no examples selected)"}

Mode: ${mode === "trained" ? "Trained-on-these-examples view" : "Base model view"}

Instructions:
- When in base model view, answer as a careful, general-purpose model that has not seen this dataset.
- When in trained view, lean toward the tone, safety habits, and accessibility cues in the examples.`;

    if (hasLocalLLM) {
      const message = await callLocalLLM({
        systemPrompt: SYSTEM_PROMPT,
        context: baseContext,
        messages,
      });
      return NextResponse.json({ message });
    }

    if (!openaiKey && !anthropicKey) {
      const demo = getDemoResponse(mode, datasetSummary, messages);
      return NextResponse.json({ message: demo });
    }

    if (anthropicKey) {
      return await callAnthropic(anthropicKey, messages, baseContext);
    }

    if (openaiKey) {
      return await callOpenAI(openaiKey, messages, baseContext);
    }

    return NextResponse.json(
      { message: "No AI provider configured" },
      { status: 500 }
    );
  } catch (error) {
    console.error("[LLM Sandbox] error", error);
    return NextResponse.json(
      { message: "Sorry, something went wrong in the LLM sandbox." },
      { status: 500 }
    );
  }
}

async function callAnthropic(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  context: string
) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-haiku-20240307",
      max_tokens: 800,
      system: SYSTEM_PROMPT + "\n\n" + context,
      messages: messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return NextResponse.json({ message: data.content[0]?.text || "No response" });
}

async function callOpenAI(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  context: string
) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      max_tokens: 800,
      messages: [
        { role: "system", content: SYSTEM_PROMPT + "\n\n" + context },
        ...messages.map((m) => ({
          role: m.role as "assistant" | "user",
          content: m.content,
        })),
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return NextResponse.json({
    message: data.choices[0]?.message?.content || "No response",
  });
}

function getDemoResponse(
  mode: "base" | "trained",
  datasetSummary: string,
  messages: Array<{ role: string; content: string }>
) {
  const last = messages[messages.length - 1]?.content || "";
  const trimmed = last.trim();

  const prefix =
    mode === "trained"
      ? "Trained-on-these-examples view (simulated):"
      : "Base model view (simulated):";

  if (!datasetSummary?.trim()) {
    return `${prefix}

There are no examples selected in the tiny dataset yet.

Try:
- Turning on 1–3 examples in the left panel
- Asking for a reply to a patron
- Comparing how the base and trained views feel different.`;
  }

  if (!trimmed) {
    return `${prefix}

You have a tiny dataset ready, but no prompt yet.

Try asking for:
- A short reply to a patron who is unsure about AI
- A plain‑language explanation of fine‑tuning
- A script you could use in a staff training.`;
  }

  return `${prefix}

You asked:
"${trimmed}"

The tiny dataset currently highlights:
${datasetSummary}

In the real world, a model trained on this dataset would:
- Copy a lot of this tone and safety habits
- Sometimes over‑apply them to new situations
- Still need human review, especially for high‑stakes topics.`;
}
