"use client";

import { useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Bot, Sparkles, Loader2 } from "lucide-react";

type LessonCoachProps = {
  lessonTitle: string;
  lessonSummary?: string;
};

type Message = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

const QUICK_ACTIONS = [
  { label: "Summarize lesson", prompt: "Give me a quick actionable summary of this lesson." },
  {
    label: "Patron script",
    prompt: "Draft an empathetic patron conversation using this lesson's best practices.",
  },
  {
    label: "Checklist",
    prompt: "Create a short checklist I can follow when applying this lesson at the service desk.",
  },
];

export function LessonCoach({ lessonTitle, lessonSummary }: LessonCoachProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "How can I help you apply this lesson today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isPending, startTransition] = useTransition();

  const sendMessage = (prompt?: string) => {
    const content = prompt || input.trim();
    if (!content) return;

    const newMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput("");

    startTransition(async () => {
      try {
        const response = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages, newMessage].map((m) => ({ role: m.role, content: m.content })),
            lessonSummary,
            lessonTitle,
          }),
        });

        const data = await response.json();
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.message || "I'm here whenever you need me.",
          },
        ]);
      } catch (error) {
        console.error(error);
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: "I couldn't reach the AI service, but I'm ready to try again.",
          },
        ]);
      }
    });
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="h-4 w-4 text-primary" />
          AI Coach
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Ask for summaries, patron scripts, or teaching tips. Responses adapt to your lesson.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.label}
              type="button"
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => sendMessage(action.prompt)}
              disabled={isPending}
            >
              <Sparkles className="h-3 w-3 text-primary" />
              {action.label}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
          {messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "assistant"
                  ? "rounded-lg bg-muted/60 p-3 text-sm"
                  : "ml-auto rounded-lg bg-primary/10 p-3 text-sm"
              }
            >
              {message.content}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Textarea
            placeholder="Ask for a recap, patron script, or teaching idea..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
          />
          <Button
            onClick={() => sendMessage()}
            disabled={isPending || !input.trim()}
            className="w-full"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ask the coach"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
