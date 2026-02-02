import { useEffect, useState } from "react";
import { Send, Sparkles, Users, MessageCircle, ThumbsUp, ThumbsDown, X, ArrowLeft } from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";
import { getAgentIcon } from "../utils/icons";

interface Agent {
  id: number;
  name: string;
  nickname?: string;
  role: string;
  department: string;
  bio: string;
  personality: string;
  avatar_color: string;
  initials: string;
  emoji: string;
  greeting_message?: string;
  specialties: string[];
  can_help_with: string[];
}

interface Message {
  id: string;
  sender: "user" | "agent";
  text: string;
  timestamp: Date;
  conversationId?: number;
}

interface ChatSession {
  agent: Agent;
  messages: Message[];
  sessionId?: string;
}

export default function AskLibrarianPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const data = await api.get("/api/v1/library-agents/");
      setAgents(data);
    } catch (_err) {
      toast.error("Failed to load library staff");
    } finally {
      setLoading(false);
    }
  };

  const startChat = (agent: Agent) => {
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
    setSelectedAgent(agent);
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
      const response = await api.post(
        `/api/v1/library-agents/${chatSession.agent.id}/chat`,
        {
          message: inputMessage,
          session_id: chatSession.sessionId,
        }
      );

      const agentMessage: Message = {
        id: `agent-${Date.now()}`,
        sender: "agent",
        text: response.response,
        timestamp: new Date(),
        conversationId: response.conversation_id,
      };

      setChatSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          messages: [...prev.messages, agentMessage],
          sessionId: response.session_id,
        };
      });
    } catch (_err) {
      toast.error("Failed to send message");
    } finally {
      setIsTyping(false);
    }
  };

  const submitFeedback = async (conversationId: number, helpful: boolean) => {
    try {
      await api.post("/api/v1/library-agents/feedback", {
        conversation_id: conversationId,
        helpful,
      });
      toast.success("Thank you for your feedback!");
    } catch (_err) {
      toast.error("Failed to submit feedback");
    }
  };

  const closeChat = () => {
    setChatSession(null);
    setSelectedAgent(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-16">
        <div className="container mx-auto px-4">
          <div className="motion-safe:animate-pulse space-y-4">
            <div className="h-8 bg-lsc-border dark:bg-earth-700 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-64 bg-lsc-border dark:bg-earth-700 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        {!chatSession ? (
          /* Agent Selection */
          <div>
            <div className="flex items-center gap-2 mb-8">
              <Users className="h-6 w-6 text-lsc-orange" />
              <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
                Choose who you'd like to talk to:
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  onClick={() => startChat(agent)}
                  className="bg-white dark:bg-earth-800 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer group border-2 border-transparent hover:border-lsc-orange"
                >
                  <div
                    className={`w-16 h-16 ${agent.avatar_color} rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform`}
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

                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        <MessageCircle className="h-4 w-4" />
                        <span>Click to chat</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Info Section */}
            <div className="mt-12 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-earth-800 dark:to-earth-700 rounded-2xl p-8 border border-blue-100 dark:border-earth-600">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center shrink-0">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    AI-Powered, Human-Inspired
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
                    These AI agents are modeled after our real library staff! While they can
                    answer many common questions, they're still learning. For complex issues or
                    personalized help, our human staff are always available at{" "}
                    <a
                      href="mailto:howdy@littleschitt.com"
                      className="text-lsc-orange hover:underline"
                    >
                      howdy@littleschitt.com
                    </a>{" "}
                    or (555) 123-4567.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Chat Interface */
          <div className="max-w-4xl mx-auto">
            {/* Back Button */}
            <button
              onClick={closeChat}
              className="flex items-center gap-2 mb-4 px-4 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-white dark:hover:bg-earth-800 rounded-xl transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Agents</span>
            </button>

            {/* Chat Header */}
            <div className="bg-white dark:bg-earth-800 rounded-t-2xl p-6 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 ${chatSession.agent.avatar_color} rounded-full flex items-center justify-center shrink-0`}
                >
                  <span className="text-lg font-bold text-white">
                    {chatSession.agent.initials}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {chatSession.agent.name}
                    </h2>
                    <span className="text-lsc-orange dark:text-lsc-orange-light">
                      {getAgentIcon(chatSession.agent.emoji, "w-5 h-5")}
                    </span>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {chatSession.agent.role} • {chatSession.agent.department}
                  </p>
                </div>
              </div>
              <button
                onClick={closeChat}
                className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-xl transition-colors"
                title="Close chat"
              >
                <X className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>

            {/* Messages */}
            <div className="bg-white dark:bg-earth-800 p-6 space-y-4 h-96 overflow-y-auto">
              {chatSession.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      message.sender === "user"
                        ? "bg-lsc-orange text-white"
                        : "bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.text}</p>
                    {message.sender === "agent" && message.conversationId && (
                      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-lsc-dark/10 dark:border-lsc-cream/10">
                        <span className="text-xs opacity-70">Was this helpful?</span>
                        <button
                          onClick={() => submitFeedback(message.conversationId!, true)}
                          className="p-1 hover:bg-white/20 dark:hover:bg-black/20 rounded"
                        >
                          <ThumbsUp className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => submitFeedback(message.conversationId!, false)}
                          className="p-1 hover:bg-white/20 dark:hover:bg-black/20 rounded"
                        >
                          <ThumbsDown className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-lsc-cream dark:bg-earth-700 rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-lsc-dark/40 dark:bg-lsc-cream/40 rounded-full motion-safe:animate-bounce"></div>
                      <div className="w-2 h-2 bg-lsc-dark/40 dark:bg-lsc-cream/40 rounded-full motion-safe:animate-bounce [animation-delay:0.2s]"></div>
                      <div className="w-2 h-2 bg-lsc-dark/40 dark:bg-lsc-cream/40 rounded-full motion-safe:animate-bounce [animation-delay:0.4s]"></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="bg-white dark:bg-earth-800 rounded-b-2xl p-4 border-t border-lsc-border dark:border-earth-700">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                  placeholder={`Ask ${chatSession.agent.name} anything...`}
                  className="flex-1 px-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
                <button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim() || isTyping}
                  className="px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-border disabled:cursor-not-allowed text-white disabled:text-lsc-dark/50 rounded-xl transition-colors flex items-center gap-2"
                >
                  <Send className="h-5 w-5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>

              {/* Specialties */}
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  {chatSession.agent.name} can help with:
                </span>
                {chatSession.agent.can_help_with.slice(0, 3).map((specialty, i) => (
                  <span
                    key={i}
                    className="text-xs px-2 py-1 bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-full"
                  >
                    {specialty}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
