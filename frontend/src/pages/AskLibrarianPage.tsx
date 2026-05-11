/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useState } from "react";
import { Send, Sparkles, Users, ArrowLeft } from "lucide-react";
import { getAgents, chatWithAgent, type LibraryAgent } from "../api/library-agents-api";
import toast from "react-hot-toast";
import { getAgentIcon } from "../utils/icons";
import { getUserMessage } from "../lib/api-client";
import { usePageTitle } from "@/hooks/usePageTitle";
import { t } from '@/i18n'

// Using LibraryAgent from API - see library-agents-api.ts

const AGENTS_LOAD_TIMEOUT_MS = 15000;

interface Message {
  id: string;
  sender: "user" | "agent";
  text: string;
  timestamp: Date;
  conversationId?: number;
}

interface ChatSession {
  agent: LibraryAgent;
  messages: Message[];
  sessionId?: string;
}

/** Small helper: toggleable bio text with "Read more / Show less" */
function ExpandableBio({ text, name }: { text: string; name: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="mb-4">
      <p
        className={`text-sm text-lsc-dark/70 dark:text-lsc-cream/70 ${expanded ? "" : "line-clamp-3"}`}
      >
        {text}
      </p>
      {text.length > 120 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose dark:hover:text-lsc-rose-light font-medium mt-1 underline underline-offset-2"
          aria-label={expanded ? `Show less about ${name}` : `Read more about ${name}`}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

export default function AskLibrarianPage() {
  usePageTitle('Ask a Librarian')
  const [agents, setAgents] = useState<LibraryAgent[]>([]);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);
  const [agentsError, setAgentsError] = useState<string | null>(null);

  const fetchAgentsData = useCallback(async () => {
    setIsLoadingAgents(true);
    setAgentsError(null);

    try {
      const data = await Promise.race([
        getAgents(),
        new Promise<LibraryAgent[]>((_, reject) =>
          setTimeout(() => reject(new Error("Agents request timed out")), AGENTS_LOAD_TIMEOUT_MS)
        ),
      ]);
      setAgents(data);
    } catch (err) {
      setAgentsError("Unable to load librarians right now");
      toast.error(getUserMessage(err, "Unable to load librarians right now"));
    } finally {
      setIsLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    fetchAgentsData();
  }, [fetchAgentsData]);

  const startChat = (agent: LibraryAgent) => {
    const greeting: Message = {
      id: `greeting-${Date.now()}`,
      sender: "agent",
      text:
        agent.greeting_message ||
        `Hi! I'm ${agent.name}, ${agent.role}. How can I help you today?`,
      timestamp: new Date(),
    };

    setChatSession({
      agent,
      messages: [greeting],
    });
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !chatSession) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: inputMessage,
      timestamp: new Date(),
    };

    setChatSession({
      ...chatSession,
      messages: [...chatSession.messages, userMessage],
    });
    setInputMessage("");
    setIsTyping(true);

    try {
      const response = await chatWithAgent(
        chatSession.agent.id,
        inputMessage,
        chatSession.sessionId
      );

      const agentMessage: Message = {
        id: `agent-${Date.now()}`,
        sender: "agent",
        text: response.response,
        timestamp: new Date(),
        ...(response.session_id ? { conversationId: parseInt(response.session_id) } : {}),
      };

      setChatSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          messages: [...prev.messages, agentMessage],
          sessionId: response.session_id,
        };
      });
    } catch (err) {
      toast.error(getUserMessage(err, "Failed to send message"));
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative bg-gradient-to-br from-earth-900/80 via-lsc-rose to-status-warning-700 p-8 rounded-xl text-center overflow-hidden">
        {/* Dark overlay for contrast */}
        <div className="absolute inset-0 bg-earth-900/20" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="h-10 w-10 text-white" />
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-white">
              Ask a Librarian
            </h1>
          </div>
          <p className="text-xl text-white max-w-2xl mx-auto">
            Chat with our friendly AI-powered library staff. They&apos;re here to help with
            recommendations, questions, and everything in between!
          </p>
        </div>
      </div>

      <div>
        {chatSession ? (
          // Chat View
          <div className="max-w-2xl mx-auto">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
              {/* Chat Header */}
              <div className="bg-lsc-rose dark:bg-lsc-rose-dark text-white p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      setChatSession(null);
                    }}
                    className="hover:bg-lsc-white dark:bg-earth-800/20 p-2 rounded-lg transition"
                  >
                    <ArrowLeft className="h-6 w-6" />
                  </button>
                  <div>
                    <h2 className="font-serif text-xl font-bold">
                      {chatSession.agent.name}
                      <span className="ml-2 text-xs font-medium bg-lsc-white/20 px-1.5 py-0.5 rounded">(AI)</span>
                    </h2>
                    <p className="text-white/90 text-sm">{chatSession.agent.role}</p>
                  </div>
                </div>
              </div>

              {/* AI Disclosure Banner */}
              <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border-b border-status-warning-200 dark:border-status-warning-800 px-4 py-3">
                <p className="text-xs text-status-warning-800 dark:text-status-warning-200">
                  You&apos;re chatting with <strong>{chatSession.agent.name}</strong>, an AI library assistant. Responses are AI-generated and may not always be accurate.
                </p>
              </div>

              {/* Messages */}
              <div className="h-64 sm:h-80 md:h-96 overflow-y-auto p-4 sm:p-6 space-y-4">
                {chatSession.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] sm:max-w-xs px-4 py-2 rounded-lg ${
                        message.sender === "user"
                          ? "bg-lsc-rose text-white rounded-br-none"
                          : "bg-lsc-border dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-bl-none"
                      }`}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-lsc-border dark:bg-earth-700 px-4 py-2 rounded-lg rounded-bl-none">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1.5">
                          <div className="w-2 h-2 bg-lsc-dark dark:bg-lsc-cream rounded-full motion-safe:animate-bounce"></div>
                          <div className="w-2 h-2 bg-lsc-dark dark:bg-lsc-cream rounded-full motion-safe:animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                          <div className="w-2 h-2 bg-lsc-dark dark:bg-lsc-cream rounded-full motion-safe:animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                        </div>
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">is thinking... (usually under 10 seconds)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <div className="border-t border-lsc-border dark:border-earth-700 p-4 flex gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                  placeholder={t('placeholder.askLibrarian.typeYourMessage')}
                  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 rounded-lg focus:outline-none focus:border-lsc-rose"
                  disabled={isTyping}
                />
                <button
                  onClick={sendMessage}
                  disabled={isTyping || !inputMessage.trim()}
                  className="bg-lsc-rose hover:bg-lsc-rose-dark disabled:opacity-50 text-white p-2 rounded-lg transition"
                >
                  <Send className="h-6 w-6" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          // Agent Selection View
          <div>
            <div className="flex items-center gap-2 mb-8">
              <Users className="h-6 w-6 text-lsc-rose dark:text-lsc-rose-light" />
              <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
                Choose a Librarian to Chat With
              </h2>
            </div>

            {isLoadingAgents ? (
              <div className="motion-safe:animate-pulse space-y-4">
                <div className="h-8 bg-lsc-border dark:bg-earth-700 rounded w-1/3"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-64 bg-lsc-border dark:bg-earth-700 rounded-xl"></div>
                  ))}
                </div>
              </div>
            ) : agentsError ? (
              <div className="max-w-2xl bg-lsc-white dark:bg-earth-800 border border-status-danger-200 dark:border-status-danger-900/40 rounded-xl p-6 shadow-sm">
                <h3 className="font-serif text-lg font-semibold text-status-danger-700 dark:text-status-danger-400 mb-2">
                  Unable to load librarians right now
                </h3>
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80 mb-4">
                  Please try again in a moment, or reach out to us directly if this keeps happening.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={fetchAgentsData}
                    className="bg-lsc-rose hover:bg-lsc-rose-dark text-white px-4 py-2 rounded-lg transition"
                  >
                    Retry
                  </button>
                  <a
                    href="/contact"
                    className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border/30 dark:hover:bg-earth-700 transition"
                  >
                    Contact the library
                  </a>
                </div>
              </div>
            ) : agents.length === 0 ? (
              <div className="max-w-2xl bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
                <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  No librarians are available right now
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Please check back soon, or visit our contact page for other ways to get help.
                </p>
              </div>
            ) : (
              <ul role="list" aria-label={t('aria.askLibrarian.availableLibrarians')} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {agents.map((agent) => (
                  <li key={agent.id}>
                    <article className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm hover:shadow-lg transition-all h-full flex flex-col">
                      <div
                        style={{ backgroundColor: agent.avatar_color || "var(--text-muted)" }}
                        className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                        aria-hidden="true"
                      >
                        <span className="text-2xl font-bold text-white">{agent.initials}</span>
                      </div>

                      <div className="text-center flex-1 flex flex-col">
                        <div className="flex items-center justify-center gap-2 mb-1">
                          <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                            {agent.name}
                          </h3>
                          <span className="text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true">
                            {getAgentIcon(agent.emoji || "", "w-5 h-5", false)}
                          </span>
                        </div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 font-medium mb-1">
                          {agent.role}
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-status-warning-700 dark:text-status-warning-300 bg-status-warning-100 dark:bg-status-warning-900/30 px-2 py-0.5 rounded-full mb-3">
                          <Sparkles className="w-3 h-3" />
                          AI Assistant
                        </span>
                        {agent.specialties?.length > 0 && (
                          <p className="text-xs text-lsc-rose dark:text-lsc-rose-light font-medium mb-2">
                            Best for: {agent.specialties.join(', ')}
                          </p>
                        )}
                        <div className="flex-1">
                          <ExpandableBio text={agent.bio} name={agent.name} />
                        </div>
                        <button
                          onClick={() => startChat(agent)}
                          aria-label={`Chat with ${agent.name}, ${agent.role}`}
                          className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose-dark dark:hover:text-status-warning-300 text-sm font-semibold"
                        >
                          Start Chat &rarr;
                        </button>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

