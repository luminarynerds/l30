import { useCallback, useEffect, useState } from "react";
import { Send, Sparkles, Users, ArrowLeft } from "lucide-react";
import { getAgents, chatWithAgent, type LibraryAgent } from "../api/library-agents-api";
import toast from "react-hot-toast";
import { getAgentIcon } from "../utils/icons";
import { getUserMessage } from "../lib/api-client";

// Using LibraryAgent from API - see library-agents-api.ts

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

const FALLBACK_AGENTS: LibraryAgent[] = [
  {
    id: -1,
    name: "Maya",
    nickname: "Research Guide",
    role: "Reference Librarian",
    department: "Reference",
    bio: "I can help with research questions, fact-checking, and finding trusted sources.",
    personality: "friendly",
    tone: "helpful",
    specialties: ["Research help", "Databases", "Citations"],
    can_help_with: ["Homework", "Research", "Source recommendations"],
    avatar_color: "bg-lsc-orange",
    initials: "M",
    emoji: "📚",
    greeting_message: "Hi! I'm Maya. What are you working on today?",
    is_active: true,
    email: null,
  },
  {
    id: -2,
    name: "Eli",
    nickname: "Tech Coach",
    role: "Digital Services Librarian",
    department: "Technology",
    bio: "I can help with ebooks, audiobooks, apps, and troubleshooting your library account.",
    personality: "calm",
    tone: "clear",
    specialties: ["Digital resources", "Device help", "Account support"],
    can_help_with: ["Libby", "Hoopla", "Login issues"],
    avatar_color: "bg-blue-600",
    initials: "E",
    emoji: "💻",
    greeting_message: "Hello! I'm Eli. Need help with an app or device?",
    is_active: true,
    email: null,
  },
];

export default function AskLibrarianPage() {
  const AGENTS_LOAD_TIMEOUT_MS = 15000;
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
      if (data.length === 0) {
        setAgents(FALLBACK_AGENTS);
        toast("Live librarians are temporarily unavailable. Showing backup assistants.");
      } else {
        setAgents(data);
      }
    } catch (err) {
      setAgentsError("Unable to load librarians right now");
      toast.error(getUserMessage(err, "Unable to load librarians right now"));
    } finally {
      setIsLoadingAgents(false);
    }
  }, [AGENTS_LOAD_TIMEOUT_MS]);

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
      if (chatSession.agent.id < 0) {
        const fallbackMessage: Message = {
          id: `fallback-${Date.now()}`,
          sender: "agent",
          text:
            "Thanks for your question. Our live librarian system is temporarily offline, but you can still reach staff through the Contact page and we'll get back to you quickly.",
          timestamp: new Date(),
        };

        setChatSession((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            messages: [...prev.messages, fallbackMessage],
          };
        });
        return;
      }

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
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-gradient-to-br from-lsc-orange to-amber-600 py-16">
        <div className="container mx-auto px-4 text-center">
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
      </div>

      <div className="container mx-auto px-4 py-12">
        {chatSession ? (
          // Chat View
          <div className="max-w-2xl mx-auto">
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
              {/* Chat Header */}
              <div className="bg-lsc-orange dark:bg-lsc-orange-dark text-white p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      setChatSession(null);
                    }}
                    className="hover:bg-white/20 p-2 rounded-lg transition"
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
                          ? "bg-lsc-orange text-white rounded-br-none"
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
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-lsc-dark dark:bg-lsc-cream rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-lsc-dark dark:bg-lsc-cream rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                        <div className="w-2 h-2 bg-lsc-dark dark:bg-lsc-cream rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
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
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:border-lsc-orange"
                  disabled={isTyping}
                />
                <button
                  onClick={sendMessage}
                  disabled={isTyping || !inputMessage.trim()}
                  className="bg-lsc-orange hover:bg-lsc-orange-dark disabled:opacity-50 text-white p-2 rounded-lg transition"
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
              <Users className="h-6 w-6 text-lsc-orange" />
              <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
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
              <div className="max-w-2xl bg-white dark:bg-earth-800 border border-red-200 dark:border-red-900/40 rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-2">
                  Unable to load librarians right now
                </h3>
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80 mb-4">
                  Please try again in a moment, or reach out to us directly if this keeps happening.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={fetchAgentsData}
                    className="bg-lsc-orange hover:bg-lsc-orange-dark text-white px-4 py-2 rounded-lg transition"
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
              <div className="max-w-2xl bg-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  No librarians are available right now
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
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
                      className={`w-16 h-16 ${agent.avatar_color} rounded-full flex items-center justify-center mx-auto mb-4`}
                    >
                      <span className="text-2xl font-bold text-white">{agent.initials}</span>
                    </div>

                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                          {agent.name}
                        </h3>
                        <span className="text-lsc-orange dark:text-lsc-orange-light">
                          {getAgentIcon(agent.emoji, "w-5 h-5")}
                        </span>
                      </div>
                      <p className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium mb-3">
                        {agent.role}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 line-clamp-3">
                        {agent.bio}
                      </p>
                      <button className="text-lsc-orange hover:text-lsc-orange-dark text-sm font-semibold">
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
