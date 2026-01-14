"use server";

import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { callLocalLLM, hasLocalLLM } from "@/lib/local-llm";

const SYSTEM_PROMPT = `You are LibLearn's AI Coach, trained to help library staff internalize training lessons, rehearse patron conversations, and apply policies safely.

Guidelines:
- Give concrete, calm guidance tailored to library contexts.
- When drafting patron scripts, include empathetic wording and optional accessibility cues.
- When summarizing, highlight actionable points and suggested next steps.
- Encourage breaks, reflection questions, or sensory awareness if the learner seems overwhelmed.
- If policy context is missing, remind the learner to consult their local guidelines.

You will receive lesson summaries and can reference them to keep answers grounded.`;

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
      { message: "Too many requests. Please wait a few seconds and try again." },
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
    const { messages = [], lessonSummary, lessonTitle } = body;

    const context = `Lesson title: ${lessonTitle || "Untitled Lesson"}
Lesson summary: ${lessonSummary || "Not provided"}

Learner message:
`;

    const openaiKey = process.env.OPENAI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    if (hasLocalLLM) {
      const message = await callLocalLLM({
        systemPrompt: SYSTEM_PROMPT,
        context,
        messages,
      });
      return NextResponse.json({ message });
    }

    if (!openaiKey && !anthropicKey) {
      return NextResponse.json({
        message: getDemoResponse(
          messages?.[messages.length - 1]?.content || "",
          context
        ),
      });
    }

    if (anthropicKey) {
      return await callAnthropic(anthropicKey, messages, context);
    }

    if (openaiKey) {
      return await callOpenAI(openaiKey, messages, context);
    }

    return NextResponse.json(
      { message: "No AI provider configured" },
      { status: 500 }
    );
  } catch (error) {
    console.error("[AI Coach] error", error);
    return NextResponse.json(
      { message: "Sorry, something went wrong." },
      { status: 500 }
    );
  }
}

async function callAnthropic(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  lessonContext: string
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
      system: SYSTEM_PROMPT + "\n\n" + lessonContext,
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
  lessonContext: string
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
        { role: "system", content: SYSTEM_PROMPT + "\n\n" + lessonContext },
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

function getDemoResponse(userMessage: string, context: string) {
  const lower = userMessage.toLowerCase();

  if (lower.includes("script") || lower.includes("patron")) {
    return `Here's a sample patron script you can adapt:

"Hi there! Thanks for your question about AI tools. I can walk you through what they can and cannot do, and we can also talk about privacy preferences. If you prefer a quiet or slower-paced explanation, just let me know. We also have printed guides near the desk."`;
  }

  if (lower.includes("summary") || lower.includes("recap")) {
    return `Summary:
- Highlight the three most practical takeaways from this lesson.
- Note any action items for your branch or team.
- Schedule a quick check-in after you've tried the new workflow.`;
  }

  return `I'm your LibLearn AI Coach. Ask me to:
• Summarize this lesson
• Draft a patron conversation
• Suggest how to teach this concept to your team
• Offer a reflection prompt or break reminder

Add OPENAI_API_KEY or ANTHROPIC_API_KEY to your environment to enable full AI responses.`;
}

