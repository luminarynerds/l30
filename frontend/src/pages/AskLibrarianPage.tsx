import { useCallback, useEffect, useState } from "react";
import { Send, Sparkles, Users, ArrowLeft } from "lucide-react";
import { getAgents, chatWithAgent, type LibraryAgent } from "../api/library-agents-api";
import toast from "react-hot-toast";
import { getAgentIcon } from "../utils/icons";
import { getUserMessage } from "../lib/api-client";
import { usePageTitle } from "@/hooks/usePageTitle";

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
        conversationId: response.session_id ? parseInt(response.session_id) : undefined,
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
      <div className="bg-gradient-to-br from-brand-accent to-amber-600 p-8 rounded-xl text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Sparkles className="h-10 w-10 text-white" />
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-white">
            Ask a Librarian
          </h1>
        </div>
        <p className="text-xl text-white/90 max-w-2xl mx-auto">
          Chat with our friendly AI-powered library staff. They're here to help with
          recommendations, questions, and everything in between!
        </p>
      </div>

      <div>
        {chatSession ? (
          // Chat View
          <div className="max-w-2xl mx-auto">
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
              {/* Chat Header */}
              <div className="bg-brand-accent dark:bg-brand-accent-dark text-white p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      setChatSession(null);
                    }}
                    className="hover:bg-white dark:bg-earth-800/20 p-2 rounded-lg transition"
                  >
                    <ArrowLeft className="h-6 w-6" />
                  </button>
                  <div>
                    <h2 className="text-xl font-bold">{chatSession.agent.name}</h2>
                    <p className="text-white/90 text-sm">{chatSession.agent.role}</p>
                  </div>
                </div>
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
                          ? "bg-brand-accent text-white rounded-br-none"
                          : "bg-brand-border dark:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-bl-none"
                      }`}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-brand-border dark:bg-earth-700 px-4 py-2 rounded-lg rounded-bl-none">
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-brand-dark dark:bg-brand-cream rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-brand-dark dark:bg-brand-cream rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                        <div className="w-2 h-2 bg-brand-dark dark:bg-brand-cream rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <div className="border-t border-brand-border dark:border-earth-700 p-4 flex gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-600 rounded-lg focus:outline-none focus:border-brand-accent"
                  disabled={isTyping}
                />
                <button
                  onClick={sendMessage}
                  disabled={isTyping || !inputMessage.trim()}
                  className="bg-brand-accent hover:bg-brand-accent-dark disabled:opacity-50 text-white p-2 rounded-lg transition"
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
              <Users className="h-6 w-6 text-brand-accent dark:text-brand-accent-light" />
              <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
                Choose a Librarian to Chat With
              </h2>
            </div>

            {isLoadingAgents ? (
              <div className="motion-safe:animate-pulse space-y-4">
                <div className="h-8 bg-brand-border dark:bg-earth-700 rounded w-1/3"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-64 bg-brand-border dark:bg-earth-700 rounded-xl"></div>
                  ))}
                </div>
              </div>
            ) : agentsError ? (
              <div className="max-w-2xl bg-white dark:bg-earth-800 border border-red-200 dark:border-red-900/40 rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-2">
                  Unable to load librarians right now
                </h3>
                <p className="text-brand-dark/80 dark:text-brand-cream/80 mb-4">
                  Please try again in a moment, or reach out to us directly if this keeps happening.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={fetchAgentsData}
                    className="bg-brand-accent hover:bg-brand-accent-dark text-white px-4 py-2 rounded-lg transition"
                  >
                    Retry
                  </button>
                  <a
                    href="/contact"
                    className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream hover:bg-brand-border/30 dark:hover:bg-earth-700 transition"
                  >
                    Contact the library
                  </a>
                </div>
              </div>
            ) : agents.length === 0 ? (
              <div className="max-w-2xl bg-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
                <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  No librarians are available right now
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
                  Please check back soon, or visit our contact page for other ways to get help.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => startChat(agent)}
                    className="bg-white dark:bg-earth-800 rounded-xl p-6 shadow-sm hover:shadow-lg hover:scale-105 transition-all text-left"
                  >
                    <div
                      style={{ backgroundColor: agent.avatar_color || "var(--text-muted)" }}
                      className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                    >
                      <span className="text-2xl font-bold text-white">{agent.initials}</span>
                    </div>

                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <h3 className="text-lg font-bold text-brand-dark dark:text-brand-cream">
                          {agent.name}
                        </h3>
                        <span className="text-brand-accent dark:text-brand-accent-light">
                          {getAgentIcon(agent.emoji || "", "w-5 h-5")}
                        </span>
                      </div>
                      <p className="text-sm text-brand-accent dark:text-brand-accent-light font-medium mb-3">
                        {agent.role}
                      </p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4 line-clamp-3">
                        {agent.bio}
                      </p>
                      <button className="text-brand-accent dark:text-brand-accent-light hover:text-brand-accent-dark dark:hover:text-amber-300 text-sm font-semibold">
                        Start Chat →
                      </button>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

