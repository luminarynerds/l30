import { useEffect, useState, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Settings, Cpu, Sparkles, TestTube, BarChart3, Save, RefreshCw,
  CheckCircle, XCircle, AlertCircle, Loader2, Download, ChevronDown, ChevronUp
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

interface OllamaModel {
  name: string;
  size?: number;
  modified_at?: string;
}

interface OllamaStatus {
  connected: boolean;
  base_url: string;
  models: OllamaModel[];
  error?: string;
}

interface AIConfig {
  id: number;
  config_key: string;
  config_value: Record<string, unknown>;
  description?: string;
  updated_at?: string;
}

interface AIStats {
  total_generations: number;
  completed: number;
  failed: number;
  generating: number;
  success_rate: number;
  average_generation_time_ms: number;
  models_used: Record<string, number>;
}

interface TestResult {
  success: boolean;
  response?: string;
  model?: string;
  generation_time_ms?: number;
  error?: string;
}

export default function AdminAISettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [, setConfigs] = useState<AIConfig[]>([]);
  const [stats, setStats] = useState<AIStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable config state
  const [briefConfig, setBriefConfig] = useState<Record<string, unknown>>({});
  const [ollamaConfig, setOllamaConfig] = useState<Record<string, unknown>>({});

  // Test generation state
  const [testPrompt, setTestPrompt] = useState("Write a brief summary about library board meetings.");
  const [testSystemPrompt, setTestSystemPrompt] = useState("");
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testing, setTesting] = useState(false);

  // Pull model state
  const [pullModelName, setPullModelName] = useState("");
  const [pulling, setPulling] = useState(false);

  // Accordion state
  const [expandedSections, setExpandedSections] = useState<string[]>(["status", "config"]);

  // Ref to track model pull refresh timeout for cleanup
  const pullRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (pullRefreshTimeoutRef.current) {
        clearTimeout(pullRefreshTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
      navigate("/");
      return;
    }
    fetchData();
  }, [user, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statusRes, configsRes, statsRes] = await Promise.all([
        api.get("/api/v1/admin/ai/ollama/status"),
        api.get("/api/v1/admin/ai/configs"),
        api.get("/api/v1/admin/ai/stats")
      ]);

      setOllamaStatus(statusRes);
      setConfigs(configsRes);
      setStats(statsRes);

      // Set editable state
      const brief = configsRes.find((c: AIConfig) => c.config_key === "meeting_brief");
      const ollama = configsRes.find((c: AIConfig) => c.config_key === "ollama");
      if (brief) setBriefConfig(brief.config_value);
      if (ollama) setOllamaConfig(ollama.config_value);
    } catch (_err) {
      console.error(_err);
      toast.error("Failed to load AI settings");
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (configKey: string, configValue: Record<string, unknown>) => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/ai/configs/${configKey}`, { config_value: configValue });
      toast.success("Configuration saved");
      fetchData();
    } catch (_err) {
      console.error(_err);
      toast.error("Failed to save configuration");
    } finally {
      setSaving(false);
    }
  };

  const runTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await api.post("/api/v1/admin/ai/test-generation", {
        prompt: testPrompt,
        system_prompt: testSystemPrompt || briefConfig.system_prompt,
        model: briefConfig.model,
        temperature: briefConfig.temperature,
        max_tokens: 500
      });
      setTestResult(result);
    } catch (_err) {
      console.error(_err);
      setTestResult({ success: false, error: "Request failed" });
    } finally {
      setTesting(false);
    }
  };

  const pullModel = async () => {
    if (!pullModelName.trim()) return;
    setPulling(true);
    try {
      await api.post(`/api/v1/admin/ai/ollama/pull-model?model_name=${encodeURIComponent(pullModelName)}`);
      toast.success(`Model ${pullModelName} pull started`);
      setPullModelName("");
      // Refresh status after a delay - store in ref for cleanup on unmount
      pullRefreshTimeoutRef.current = setTimeout(fetchData, 5000);
    } catch (err: unknown) {
      toast.error(err.response?.data?.detail || "Failed to pull model");
    } finally {
      setPulling(false);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section)
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return "Unknown";
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) return `${gb.toFixed(1)} GB`;
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(0)} MB`;
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
          <Settings className="h-8 w-8" />
          AI Fine-Tuning
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
          Configure and test AI-powered features for board meeting preparation.
        </p>
      </div>

      <div className="space-y-6">
        {/* Ollama Status Section */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <button
            onClick={() => toggleSection("status")}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <Cpu className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Ollama Server Status</span>
              {ollamaStatus?.connected ? (
                <span className="flex items-center gap-1 text-green-600 text-sm">
                  <CheckCircle className="h-4 w-4" /> Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-red-600 text-sm">
                  <XCircle className="h-4 w-4" /> Disconnected
                </span>
              )}
            </div>
            {expandedSections.includes("status") ? (
              <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            ) : (
              <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            )}
          </button>

          {expandedSections.includes("status") && (
            <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700 pt-4">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Server URL</p>
                  <p className="font-mono text-lsc-dark dark:text-lsc-border">{ollamaStatus?.base_url}</p>
                  {ollamaStatus?.error && (
                    <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" /> {ollamaStatus.error}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">Available Models</p>
                  {ollamaStatus?.models && ollamaStatus.models.length > 0 ? (
                    <ul className="space-y-1">
                      {ollamaStatus.models.map((model) => (
                        <li key={model.name} className="flex items-center justify-between text-sm">
                          <span className="font-mono text-lsc-dark dark:text-lsc-cream/80">{model.name}</span>
                          <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{formatBytes(model.size)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-lsc-dark/70 text-sm">No models installed</p>
                  )}
                </div>
              </div>

              {/* Pull Model */}
              <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">Pull New Model</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pullModelName}
                    onChange={(e) => setPullModelName(e.target.value)}
                    placeholder="e.g., llama3.2:3b, mistral:7b"
                    className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                  />
                  <button
                    onClick={pullModel}
                    disabled={pulling || !pullModelName.trim()}
                    className="px-4 py-2 bg-lsc-brown text-white rounded-2xl hover:bg-lsc-brown disabled:opacity-50 flex items-center gap-2"
                  >
                    {pulling ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Download className="h-4 w-4" />}
                    Pull
                  </button>
                </div>
              </div>

              <button
                onClick={fetchData}
                className="mt-4 text-sm text-lsc-dark/70 hover:text-lsc-dark flex items-center gap-1"
              >
                <RefreshCw className="h-4 w-4" /> Refresh status
              </button>
            </div>
          )}
        </div>

        {/* Model Configuration Section */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <button
            onClick={() => toggleSection("config")}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-lsc-orange" />
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Meeting Brief Configuration</span>
            </div>
            {expandedSections.includes("config") ? (
              <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            ) : (
              <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            )}
          </button>

          {expandedSections.includes("config") && (
            <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700 pt-4 space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ai-model-select" className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Model</label>
                  <select
                    id="ai-model-select"
                    value={briefConfig.model || ""}
                    onChange={(e) => setBriefConfig({ ...briefConfig, model: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                  >
                    {ollamaStatus?.models?.map((m) => (
                      <option key={m.name} value={m.name}>{m.name}</option>
                    ))}
                    <option value="llama3.2:3b">llama3.2:3b (default)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                    Temperature ({briefConfig.temperature || 0.7})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={briefConfig.temperature || 0.7}
                    onChange={(e) => setBriefConfig({ ...briefConfig, temperature: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Max Tokens</label>
                  <input
                    type="number"
                    value={briefConfig.max_tokens || 2000}
                    onChange={(e) => setBriefConfig({ ...briefConfig, max_tokens: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">System Prompt</label>
                <textarea
                  value={briefConfig.system_prompt || ""}
                  onChange={(e) => setBriefConfig({ ...briefConfig, system_prompt: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                />
              </div>

              <div>
                <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Brief Prompt Template</label>
                <textarea
                  value={briefConfig.brief_prompt_template || ""}
                  onChange={(e) => setBriefConfig({ ...briefConfig, brief_prompt_template: e.target.value })}
                  rows={5}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100 font-mono text-sm"
                />
                <p className="text-xs text-lsc-dark/70 mt-1">
                  Available placeholders: {"{title}"}, {"{meeting_type}"}, {"{date}"}, {"{description}"}, {"{agenda_items}"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="enabled"
                  checked={briefConfig.enabled !== false}
                  onChange={(e) => setBriefConfig({ ...briefConfig, enabled: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="enabled" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Enable AI brief generation
                </label>
              </div>

              <button
                onClick={() => saveConfig("meeting_brief", briefConfig)}
                disabled={saving}
                className="px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
                Save Configuration
              </button>
            </div>
          )}
        </div>

        {/* Test Generation Section */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <button
            onClick={() => toggleSection("test")}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <TestTube className="h-5 w-5 text-purple-500" />
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Test Generation</span>
            </div>
            {expandedSections.includes("test") ? (
              <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            ) : (
              <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            )}
          </button>

          {expandedSections.includes("test") && (
            <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700 pt-4 space-y-4">
              <div>
                <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Test Prompt</label>
                <textarea
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  rows={3}
                  placeholder="Enter a test prompt..."
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                />
              </div>

              <div>
                <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                  System Prompt Override (optional)
                </label>
                <textarea
                  value={testSystemPrompt}
                  onChange={(e) => setTestSystemPrompt(e.target.value)}
                  rows={2}
                  placeholder="Leave empty to use configured system prompt"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                />
              </div>

              <button
                onClick={runTest}
                disabled={testing || !ollamaStatus?.connected}
                className="px-4 py-2 bg-purple-600 text-white rounded-2xl hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
              >
                {testing ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <TestTube className="h-4 w-4" />}
                Run Test
              </button>

              {testResult && (
                <div className={`p-4 rounded-2xl ${testResult.success ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800" : "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"}`}>
                  {testResult.success ? (
                    <>
                      <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-2">
                        <CheckCircle className="h-4 w-4" />
                        <span className="font-medium">Generation successful</span>
                        <span className="text-sm text-green-600 dark:text-green-400">
                          ({testResult.model}, {testResult.generation_time_ms}ms)
                        </span>
                      </div>
                      <p className="text-lsc-dark dark:text-lsc-cream/80 whitespace-pre-wrap text-sm">
                        {testResult.response}
                      </p>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
                      <XCircle className="h-4 w-4" />
                      <span>{testResult.error}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Statistics Section */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <button
            onClick={() => toggleSection("stats")}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-blue-500" />
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Usage Statistics</span>
            </div>
            {expandedSections.includes("stats") ? (
              <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            ) : (
              <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            )}
          </button>

          {expandedSections.includes("stats") && stats && (
            <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700 pt-4">
              <div className="grid md:grid-cols-4 gap-4">
                <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-4 text-center">
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.total_generations}</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Generations</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-2xl p-4 text-center">
                  <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.completed}</p>
                  <p className="text-sm text-green-600 dark:text-green-400">Completed</p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 rounded-2xl p-4 text-center">
                  <p className="text-2xl font-bold text-red-700 dark:text-red-300">{stats.failed}</p>
                  <p className="text-sm text-red-600 dark:text-red-400">Failed</p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4 text-center">
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{stats.success_rate.toFixed(0)}%</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">Success Rate</p>
                </div>
              </div>

              <div className="mt-4 grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Avg Generation Time</p>
                  <p className="font-semibold text-lsc-dark dark:text-lsc-border">
                    {stats.average_generation_time_ms > 0
                      ? `${(stats.average_generation_time_ms / 1000).toFixed(1)}s`
                      : "No data"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Models Used</p>
                  {Object.keys(stats.models_used).length > 0 ? (
                    <ul className="text-sm text-lsc-dark dark:text-lsc-cream/80">
                      {Object.entries(stats.models_used).map(([model, count]) => (
                        <li key={model}>
                          <span className="font-mono">{model}</span>: {count} times
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No data</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Server Configuration Section */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <button
            onClick={() => toggleSection("server")}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <Settings className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Server Configuration</span>
            </div>
            {expandedSections.includes("server") ? (
              <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            ) : (
              <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            )}
          </button>

          {expandedSections.includes("server") && (
            <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700 pt-4 space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Ollama Base URL</label>
                  <input
                    type="text"
                    value={ollamaConfig.base_url || ""}
                    onChange={(e) => setOllamaConfig({ ...ollamaConfig, base_url: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Timeout (seconds)</label>
                  <input
                    type="number"
                    value={ollamaConfig.timeout_seconds || 120}
                    onChange={(e) => setOllamaConfig({ ...ollamaConfig, timeout_seconds: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                  />
                </div>

                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Retry Attempts</label>
                  <input
                    type="number"
                    value={ollamaConfig.retry_attempts || 2}
                    onChange={(e) => setOllamaConfig({ ...ollamaConfig, retry_attempts: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                  />
                </div>
              </div>

              <button
                onClick={() => saveConfig("ollama", ollamaConfig)}
                disabled={saving}
                className="px-4 py-2 bg-lsc-brown text-white rounded-2xl hover:bg-lsc-brown disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
                Save Server Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
