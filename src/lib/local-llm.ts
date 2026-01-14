const OLLAMA_MODEL = process.env.LOCAL_LLM_OLLAMA_MODEL;
const OLLAMA_URL =
  process.env.LOCAL_LLM_OLLAMA_URL || "http://127.0.0.1:11434/api/chat";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type LocalLLMParams = {
  systemPrompt: string;
  context?: string;
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
};

export const hasLocalLLM = Boolean(OLLAMA_MODEL);

export async function callLocalLLM({
  systemPrompt,
  context,
  messages,
}: LocalLLMParams): Promise<string> {
  if (!OLLAMA_MODEL) {
    throw new Error(
      "LOCAL_LLM_OLLAMA_MODEL is not set but hasLocalLLM was true."
    );
  }

  const combinedSystem =
    systemPrompt + (context ? `\n\n${context.trim()}` : "");

  const chatMessages: ChatMessage[] = [
    { role: "system", content: combinedSystem },
    ...messages.map(
      (m): ChatMessage => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })
    ),
  ];

  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages: chatMessages,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Local LLM (Ollama) error: ${response.status} ${response.statusText}`
    );
  }

  const data = (await response.json()) as {
    message?: { content?: string };
  };

  return data.message?.content || "No response from local model";
}
