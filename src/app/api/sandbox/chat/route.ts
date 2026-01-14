import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { callLocalLLM, hasLocalLLM } from "@/lib/local-llm";

// Rate limit: 20 requests per minute per IP

const SYSTEM_PROMPT = `You are a helpful coding assistant in a learning sandbox environment.
Your job is to help students understand code, debug issues, and learn programming concepts.

Guidelines:
- Give concise, clear explanations
- When showing code, explain what each part does
- Encourage experimentation and learning
- If the user's code has issues, explain why and how to fix them
- Suggest improvements when relevant
- Be encouraging and supportive

The user is working in a browser-based code editor with live preview.`;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ||
             request.headers.get("x-real-ip") ||
             "anonymous";

  const { success, remaining, resetIn } = rateLimit(ip, {
    windowMs: 60000,
    maxRequests: 20,
  });

  if (!success) {
    return NextResponse.json(
      { message: "Too many requests. Please wait a moment before trying again." },
      {
        status: 429,
        headers: {
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(resetIn / 1000)),
        },
      }
    );
  }

  try {
    const body = await request.json();
    const { messages, codeContext } = body;

    // Check for API keys
    const openaiKey = process.env.OPENAI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    if (hasLocalLLM) {
      const message = await callLocalLLM({
        systemPrompt: SYSTEM_PROMPT,
        context: codeContext,
        messages: messages || [],
      });
      return NextResponse.json({ message });
    }

    if (!openaiKey && !anthropicKey) {
      // Return a helpful demo response when no API is configured
      return NextResponse.json({
        message: getDemoResponse(messages[messages.length - 1]?.content || "", codeContext),
      });
    }

    // Prefer Anthropic if available, fall back to OpenAI
    if (anthropicKey) {
      return await callAnthropic(anthropicKey, messages, codeContext);
    } else if (openaiKey) {
      return await callOpenAI(openaiKey, messages, codeContext);
    }

    return NextResponse.json({ message: "No AI provider configured" });
  } catch (error) {
    console.error("Sandbox chat error:", error);
    return NextResponse.json(
      { message: "Sorry, something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

async function callAnthropic(apiKey: string, messages: Array<{role: string; content: string}>, codeContext: string) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-haiku-20240307",
      max_tokens: 1024,
      system: SYSTEM_PROMPT + "\n\n" + codeContext,
      messages: messages.map(m => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return NextResponse.json({
    message: data.content[0]?.text || "No response",
  });
}

async function callOpenAI(apiKey: string, messages: Array<{role: string; content: string}>, codeContext: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      max_tokens: 1024,
      messages: [
        { role: "system", content: SYSTEM_PROMPT + "\n\n" + codeContext },
        ...messages.map(m => ({
          role: m.role as "user" | "assistant",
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

// Demo responses when no API is configured
function getDemoResponse(userMessage: string, codeContext: string): string {
  const lowerMessage = userMessage.toLowerCase();

  if (lowerMessage.includes("explain")) {
    return `Looking at your code, I can see you're working with a basic setup.

To get full AI assistance, add one of these to your .env.local:
• OPENAI_API_KEY=your-key
• ANTHROPIC_API_KEY=your-key

In the meantime, here are some tips:
1. Try modifying the values and see what changes
2. Check the console for any errors
3. Experiment with different approaches!`;
  }

  if (lowerMessage.includes("improve") || lowerMessage.includes("better")) {
    return `Here are some general improvements to consider:

1. **Add comments** - Help future you understand the code
2. **Use meaningful names** - Variables should describe their purpose
3. **Break into smaller functions** - Each function should do one thing
4. **Handle edge cases** - What happens with empty or invalid input?

For personalized suggestions, add your API key to .env.local.`;
  }

  if (lowerMessage.includes("debug") || lowerMessage.includes("error") || lowerMessage.includes("fix")) {
    return `Common debugging steps:

1. **Check the console** - Look for red error messages
2. **Verify syntax** - Missing brackets, quotes, or semicolons?
3. **Log values** - Add console.log() to trace the flow
4. **Check variable names** - Typos are a common culprit!

For AI-powered debugging, add your API key to .env.local.`;
  }

  if (lowerMessage.includes("feature") || lowerMessage.includes("add")) {
    return `Great idea! Here's how to approach adding features:

1. **Plan first** - What exactly should it do?
2. **Start small** - Get the basic version working
3. **Test as you go** - Don't wait until the end
4. **Iterate** - Improve once it works

For code generation help, add your API key to .env.local.`;
  }

  return `I'm the sandbox AI assistant! I can help you:

• **Explain code** - "Explain this code"
• **Suggest improvements** - "How can I improve this?"
• **Debug issues** - "Help me debug"
• **Add features** - "Add a new feature"

To enable full AI capabilities, add OPENAI_API_KEY or ANTHROPIC_API_KEY to your .env.local file.`;
}
