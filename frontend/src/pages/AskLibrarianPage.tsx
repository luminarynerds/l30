import { useEffect, useState } from "react";
import { Sparkles, Users, CheckCircle } from "lucide-react";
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
        {/* Chat temporarily disabled message */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-8 text-center">
            <CheckCircle className="h-16 w-16 text-blue-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-blue-800 dark:text-blue-200 mb-2">
              Thank You for Your Interest
            </h2>
            <p className="text-blue-700 dark:text-blue-300 mb-4">
              Our AI chat feature is temporarily unavailable while we make improvements.
            </p>
            <p className="text-blue-600 dark:text-blue-400 text-sm">
              In the meantime, our human staff are happy to help! Contact us at{" "}
              <a
                href="mailto:howdy@littleschitt.com"
                className="underline hover:no-underline font-medium"
              >
                howdy@littleschitt.com
              </a>{" "}
              or call (555) 123-4567.
            </p>
          </div>
        </div>

        {/* Still show the agents but as display only */}
        <div>
          <div className="flex items-center gap-2 mb-8">
            <Users className="h-6 w-6 text-lsc-orange" />
            <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Meet Our Library Staff
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="bg-white dark:bg-earth-800 rounded-2xl p-6 shadow-sm opacity-75"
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
                  Real Humans, Real Help
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
                  While our AI assistants take a break, our wonderful human staff are here to help
                  with all your library needs. Reach out to us at{" "}
                  <a
                    href="mailto:howdy@littleschitt.com"
                    className="text-lsc-orange hover:underline"
                  >
                    howdy@littleschitt.com
                  </a>{" "}
                  or call (555) 123-4567.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
