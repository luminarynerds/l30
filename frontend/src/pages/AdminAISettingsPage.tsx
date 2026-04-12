import * as Sentry from "@sentry/browser"
import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Settings, Cpu, Sparkles, TestTube, BarChart3, Save, RefreshCw,
  CheckCircle, XCircle, AlertCircle, Loader2, Download,
  Shield, Bot, Gauge, ScrollText, Plus, Trash2, ToggleLeft, ToggleRight, Edit3
} from "lucide-react";
import api from "../api/api";
import toast from "react-hot-toast";
import { AdminShell } from "../components/shells";
import { useTranslation} from '@/i18n'

// ============================================================================
// Types
// ============================================================================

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

interface Guardrail {
  id: number;
  name: string;
  description?: string;
  rule_type: string;
  rule_config: Record<string, unknown>;
  applies_to_tools: string[];
  priority: number;
  enabled: boolean;
}

interface AllowedModel {
  id: number;
  model_name: string;
  display_name?: string;
  description?: string;
  max_tokens_limit: number;
  allowed_temperature_min: number;
  allowed_temperature_max: number;
  enabled: boolean;
}

interface UsageLimit {
  id: number;
  role: string;
  daily_limit: number;
  hourly_limit: number;
  max_tokens_per_request: number;
  enabled: boolean;
}

interface AITool {
  id: number;
  tool_id: string;
  name: string;
  description?: string;
  system_prompt: string;
  temperature: number;
  max_tokens: number;
  model: string;
  icon?: string;
  category?: string;
  enabled: boolean;
  in_library_only: boolean;
  requires_auth: boolean;
  sort_order: number;
  usage_count: number;
}

interface UsageLogEntry {
  id: number;
  user_id?: number;
  tool_id?: string;
  model_used?: string;
  prompt_preview?: string;
  response_preview?: string;
  generation_time_ms?: number;
  guardrails_triggered: number[];
  was_blocked: boolean;
  block_reason?: string;
  success: boolean;
  created_at?: string;
}

interface UsageSummary {
  period_days: number;
  total_requests: number;
  successful: number;
  blocked: number;
  failed: number;
  block_rate: number;
  avg_generation_time_ms: number;
  tool_usage: Record<string, { total: number; blocked: number; tokens: number }>;
  guardrail_hits: Record<string, number>;
}

// ============================================================================
// Tab Navigation
// ============================================================================

type TabId = "status" | "tools" | "guardrails" | "models" | "limits" | "config" | "test" | "audit";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "status", label: "Server", icon: Cpu },
  { id: "tools", label: "AI Tools", icon: Bot },
  { id: "guardrails", label: "Guardrails", icon: Shield },
  { id: "models", label: "Models", icon: Sparkles },
  { id: "limits", label: "Usage Limits", icon: Gauge },
  { id: "config", label: "Fine-Tuning", icon: Settings },
  { id: "test", label: "Test", icon: TestTube },
  { id: "audit", label: "Audit Log", icon: ScrollText },
];

// ============================================================================
// Reusable Components
// ============================================================================

function SectionCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-lsc-white dark:bg-earth-800 rounded-xl shadow p-6 ${className}`}>
      {children}
    </div>
  );
}

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
      {children}
    </label>
  );
}

function InputField({ value, onChange, type = "text", placeholder, className = "", ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={`w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100 ${className}`}
      {...rest}
    />
  );
}

function TextArea({ value, onChange, rows = 3, placeholder, className = "" }: { value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; rows?: number; placeholder?: string; className?: string }) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      rows={rows}
      placeholder={placeholder}
      className={`w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100 ${className}`}
    />
  );
}

function PrimaryButton({ children, onClick, disabled, className = "" }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2 ${className}`}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick, disabled, className = "" }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 bg-lsc-brown text-white rounded-xl hover:bg-lsc-brown/90 disabled:opacity-50 flex items-center gap-2 ${className}`}
    >
      {children}
    </button>
  );
}

function DangerButton({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm flex items-center gap-1 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function StatCard({ value, label, color }: { value: string | number; label: string; color: string }) {
  const colorClasses: Record<string, string> = {
    default: "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream",
    green: "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300",
    red: "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300",
    blue: "bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light",
    orange: "bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300",
  };
  return (
    <div className={`rounded-xl p-4 text-center ${colorClasses[color] || colorClasses.default}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm opacity-80">{label}</p>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function AdminAISettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>("status");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Original data
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [, setConfigs] = useState<AIConfig[]>([]);
  const [stats, setStats] = useState<AIStats | null>(null);
  const [briefConfig, setBriefConfig] = useState<Record<string, unknown>>({});
  const [ollamaConfig, setOllamaConfig] = useState<Record<string, unknown>>({});

  // Test generation
  const [testPrompt, setTestPrompt] = useState("Write a brief summary about library board meetings.");
  const [testSystemPrompt, setTestSystemPrompt] = useState("");
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testing, setTesting] = useState(false);

  // Pull model
  const [pullModelName, setPullModelName] = useState("");
  const [pulling, setPulling] = useState(false);
  const pullRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // New admin data
  const [guardrails, setGuardrails] = useState<Guardrail[]>([]);
  const [allowedModels, setAllowedModels] = useState<AllowedModel[]>([]);
  const [usageLimits, setUsageLimits] = useState<UsageLimit[]>([]);
  const [aiTools, setAiTools] = useState<AITool[]>([]);
  const [usageLogs, setUsageLogs] = useState<UsageLogEntry[]>([]);
  const [usageSummary, setUsageSummary] = useState<UsageSummary | null>(null);

  // Editing states
  const [editingTool, setEditingTool] = useState<AITool | null>(null);
  const [editingGuardrail, setEditingGuardrail] = useState<Partial<Guardrail> | null>(null);
  const [editingModel, setEditingModel] = useState<Partial<AllowedModel> | null>(null);
  const [editingLimit, setEditingLimit] = useState<Partial<UsageLimit> | null>(null);

  useEffect(() => {
    return () => {
      if (pullRefreshTimeoutRef.current) clearTimeout(pullRefreshTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!user || !["admin", "super_admin"].includes(user.role)) {
      navigate("/");
      return;
    }
    fetchCoreData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, navigate]);

  const fetchCoreData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, configsRes, statsRes] = await Promise.all([
        api.get("/api/v1/admin/ai/ollama/status"),
        api.get("/api/v1/admin/ai/configs"),
        api.get("/api/v1/admin/ai/stats"),
      ]);
      setOllamaStatus(statusRes);
      setConfigs(configsRes);
      setStats(statsRes);

      const brief = configsRes.find((c: AIConfig) => c.config_key === "meeting_brief");
      const ollama = configsRes.find((c: AIConfig) => c.config_key === "ollama");
      if (brief) setBriefConfig(brief.config_value);
      if (ollama) setOllamaConfig(ollama.config_value);
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
      toast.error(t('admin.adminAISettings.failedToLoadAiSettings'));
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lazy-load tab data
  useEffect(() => {
    if (loading) return;
    if (activeTab === "guardrails" && guardrails.length === 0) fetchGuardrails();
    if (activeTab === "models" && allowedModels.length === 0) fetchAllowedModels();
    if (activeTab === "limits" && usageLimits.length === 0) fetchUsageLimits();
    if (activeTab === "tools" && aiTools.length === 0) fetchAiTools();
    if (activeTab === "audit" && usageLogs.length === 0) fetchAuditData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, loading]);

  const fetchGuardrails = async () => {
    try {
      const res = await api.get("/api/v1/admin/ollama/guardrails");
      setGuardrails(res);
    } catch { toast.error(t('admin.adminAISettings.failedToLoadGuardrails')); }
  };

  const fetchAllowedModels = async () => {
    try {
      const res = await api.get("/api/v1/admin/ollama/models/allowlist");
      setAllowedModels(res);
    } catch { toast.error(t('admin.adminAISettings.failedToLoadModelAllowlist')); }
  };

  const fetchUsageLimits = async () => {
    try {
      const res = await api.get("/api/v1/admin/ollama/usage-limits");
      setUsageLimits(res);
    } catch { toast.error(t('admin.adminAISettings.failedToLoadUsageLimits')); }
  };

  const fetchAiTools = async () => {
    try {
      const res = await api.get("/api/v1/admin/ollama/tools");
      setAiTools(res);
    } catch { toast.error(t('admin.adminAISettings.failedToLoadAiTools')); }
  };

  const fetchAuditData = async () => {
    try {
      const [logsRes, summaryRes] = await Promise.all([
        api.get("/api/v1/admin/ollama/usage-logs?limit=50"),
        api.get("/api/v1/admin/ollama/usage-logs/summary?days=7"),
      ]);
      setUsageLogs(logsRes.items || []);
      setUsageSummary(summaryRes);
    } catch { toast.error(t('admin.adminAISettings.failedToLoadAuditData')); }
  };

  // Config save helpers
  const saveConfig = async (configKey: string, configValue: Record<string, unknown>) => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/ai/configs/${configKey}`, { config_value: configValue });
      toast.success(t('adminAISettings.toast.configurationSaved'));
      fetchCoreData();
    } catch { toast.error(t('admin.adminAISettings.failedToSaveConfiguration')); }
    finally { setSaving(false); }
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
        max_tokens: 500,
      });
      setTestResult(result);
    } catch { setTestResult({ success: false, error: "Request failed" }); }
    finally { setTesting(false); }
  };

  const pullModel = async () => {
    if (!pullModelName.trim()) return;
    setPulling(true);
    try {
      await api.post(`/api/v1/admin/ai/ollama/pull-model?model_name=${encodeURIComponent(pullModelName)}`);
      toast.success(t('adminAISettings.toast.modelPullStarted', { model: pullModelName }));
      setPullModelName("");
      pullRefreshTimeoutRef.current = setTimeout(fetchCoreData, 5000);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || "Failed to pull model";
      toast.error(msg);
    } finally { setPulling(false); }
  };

  // Guardrail CRUD
  const saveGuardrail = async () => {
    if (!editingGuardrail) return;
    setSaving(true);
    try {
      if (editingGuardrail.id) {
        await api.put(`/api/v1/admin/ollama/guardrails/${editingGuardrail.id}`, editingGuardrail);
        toast.success(t('adminAISettings.toast.guardrailUpdated'));
      } else {
        await api.post("/api/v1/admin/ollama/guardrails", editingGuardrail);
        toast.success(t('adminAISettings.toast.guardrailCreated'));
      }
      setEditingGuardrail(null);
      fetchGuardrails();
    } catch { toast.error(t('admin.adminAISettings.failedToSaveGuardrail')); }
    finally { setSaving(false); }
  };

  const deleteGuardrail = async (id: number) => {
    try {
      await api.delete(`/api/v1/admin/ollama/guardrails/${id}`);
      toast.success(t('adminAISettings.toast.guardrailDeleted'));
      fetchGuardrails();
    } catch { toast.error(t('admin.adminAISettings.failedToDeleteGuardrail')); }
  };

  // Model allowlist CRUD
  const saveAllowedModel = async () => {
    if (!editingModel) return;
    setSaving(true);
    try {
      if (editingModel.id) {
        await api.put(`/api/v1/admin/ollama/models/allowlist/${editingModel.id}`, editingModel);
        toast.success(t('adminAISettings.toast.modelUpdated'));
      } else {
        await api.post("/api/v1/admin/ollama/models/allowlist", editingModel);
        toast.success(t('admin.adminAISettings.modelAddedToAllowlist'));
      }
      setEditingModel(null);
      fetchAllowedModels();
    } catch { toast.error(t('admin.adminAISettings.failedToSaveModel')); }
    finally { setSaving(false); }
  };

  const deleteAllowedModel = async (id: number) => {
    try {
      await api.delete(`/api/v1/admin/ollama/models/allowlist/${id}`);
      toast.success(t('admin.adminAISettings.modelRemovedFromAllowlist'));
      fetchAllowedModels();
    } catch { toast.error(t('admin.adminAISettings.failedToRemoveModel')); }
  };

  // Usage limits CRUD
  const saveUsageLimit = async () => {
    if (!editingLimit) return;
    setSaving(true);
    try {
      if (editingLimit.id) {
        await api.put(`/api/v1/admin/ollama/usage-limits/${editingLimit.id}`, editingLimit);
        toast.success(t('adminAISettings.toast.usageLimitUpdated'));
      } else {
        await api.post("/api/v1/admin/ollama/usage-limits", editingLimit);
        toast.success(t('adminAISettings.toast.usageLimitCreated'));
      }
      setEditingLimit(null);
      fetchUsageLimits();
    } catch { toast.error(t('admin.adminAISettings.failedToSaveUsageLimit')); }
    finally { setSaving(false); }
  };

  const deleteUsageLimit = async (id: number) => {
    try {
      await api.delete(`/api/v1/admin/ollama/usage-limits/${id}`);
      toast.success(t('adminAISettings.toast.usageLimitDeleted'));
      fetchUsageLimits();
    } catch { toast.error(t('admin.adminAISettings.failedToDeleteUsageLimit')); }
  };

  // Tool toggling and prompt editing
  const toggleTool = async (toolId: string, enabled: boolean) => {
    try {
      await api.put(`/api/v1/admin/ollama/tools/${toolId}/toggle?enabled=${enabled}`, {});
      toast.success(t('adminAISettings.toast.toolToggled', { action: enabled ? 'enabled' : 'disabled' }));
      fetchAiTools();
    } catch { toast.error(t('admin.adminAISettings.failedToToggleTool')); }
  };

  const saveToolPrompt = async () => {
    if (!editingTool) return;
    setSaving(true);
    try {
      await api.put(`/api/v1/ai-tools/admin/tools/${editingTool.tool_id}`, {
        system_prompt: editingTool.system_prompt,
        temperature: editingTool.temperature,
        max_tokens: editingTool.max_tokens,
        model: editingTool.model,
        name: editingTool.name,
        description: editingTool.description,
        in_library_only: editingTool.in_library_only,
        requires_auth: editingTool.requires_auth,
      });
      toast.success(t('adminAISettings.toast.toolUpdated'));
      setEditingTool(null);
      fetchAiTools();
    } catch { toast.error(t('admin.adminAISettings.failedToUpdateTool')); }
    finally { setSaving(false); }
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return "Unknown";
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) return `${gb.toFixed(1)} GB`;
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(0)} MB`;
  };

  const ruleTypeLabels: Record<string, string> = {
    blocked_topic: "Blocked Topic",
    required_disclaimer: "Required Disclaimer",
    content_filter: "Content Filter",
    response_prefix: "Response Prefix",
  };

  // ============================================================================
  // Render Tab Content
  // ============================================================================

  const renderStatusTab = () => (
    <div className="space-y-6">
      <SectionCard>
        <div className="flex items-center gap-3 mb-4">
          <Cpu className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Ollama Server Status</h3>
          {ollamaStatus?.connected ? (
            <span className="flex items-center gap-1 text-green-600 text-sm"><CheckCircle className="h-4 w-4" /> Connected</span>
          ) : (
            <span className="flex items-center gap-1 text-red-600 text-sm"><XCircle className="h-4 w-4" /> Disconnected</span>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Server URL</p>
            <p className="font-mono text-lsc-dark dark:text-earth-300">{ollamaStatus?.base_url}</p>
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
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">No models installed</p>
            )}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">Pull New Model</p>
          <div className="flex gap-2">
            <InputField
              value={pullModelName}
              onChange={(e) => setPullModelName(e.target.value)}
              placeholder={t('placeholder.adminAISettings.egLlama323bMistral7b')}
            />
            <SecondaryButton onClick={pullModel} disabled={pulling || !pullModelName.trim()}>
              {pulling ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Download className="h-4 w-4" />}
              Pull
            </SecondaryButton>
          </div>
        </div>

        <button onClick={fetchCoreData} className="mt-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark flex items-center gap-1">
          <RefreshCw className="h-4 w-4" /> Refresh status
        </button>
      </SectionCard>

      {/* Stats */}
      {stats && (
        <SectionCard>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-earth-600" /> Usage Statistics
          </h3>
          <div className="grid md:grid-cols-4 gap-4">
            <StatCard value={stats.total_generations} label="Total Generations" color="default" />
            <StatCard value={stats.completed} label="Completed" color="green" />
            <StatCard value={stats.failed} label="Failed" color="red" />
            <StatCard value={`${stats.success_rate.toFixed(0)}%`} label="Success Rate" color="blue" />
          </div>
          <div className="mt-4 grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Avg Generation Time</p>
              <p className="font-semibold text-lsc-dark dark:text-earth-300">
                {stats.average_generation_time_ms > 0 ? `${(stats.average_generation_time_ms / 1000).toFixed(1)}s` : "No data"}
              </p>
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Models Used</p>
              {Object.keys(stats.models_used).length > 0 ? (
                <ul className="text-sm text-lsc-dark dark:text-lsc-cream/80">
                  {Object.entries(stats.models_used).map(([model, count]) => (
                    <li key={model}><span className="font-mono">{model}</span>: {count} times</li>
                  ))}
                </ul>
              ) : (<p className="text-lsc-dark/70 dark:text-lsc-cream/70">No data</p>)}
            </div>
          </div>
        </SectionCard>
      )}

      {/* Server Config */}
      <SectionCard>
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5" /> Server Configuration
        </h3>
        <div className="grid md:grid-cols-3 gap-4 mb-4">
          <div>
            <Label>Ollama Base URL</Label>
            <InputField value={String(ollamaConfig.base_url || "")} onChange={(e) => setOllamaConfig({ ...ollamaConfig, base_url: e.target.value })} className="font-mono" />
          </div>
          <div>
            <Label>Timeout (seconds)</Label>
            <InputField type="number" value={Number(ollamaConfig.timeout_seconds || 120)} onChange={(e) => setOllamaConfig({ ...ollamaConfig, timeout_seconds: parseInt(e.target.value) })} />
          </div>
          <div>
            <Label>Retry Attempts</Label>
            <InputField type="number" value={Number(ollamaConfig.retry_attempts || 2)} onChange={(e) => setOllamaConfig({ ...ollamaConfig, retry_attempts: parseInt(e.target.value) })} />
          </div>
        </div>
        <SecondaryButton onClick={() => saveConfig("ollama", ollamaConfig)} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
          Save Server Settings
        </SecondaryButton>
      </SectionCard>
    </div>
  );

  const renderToolsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">AI Tool Personalities</h3>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminAISettings.managePromptsModelsAndAccess')}</p>
      </div>

      {editingTool && (
        <SectionCard className="border-2 border-lsc-orange">
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Editing: {editingTool.name}</h4>
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Name</Label>
                <InputField value={editingTool.name} onChange={(e) => setEditingTool({ ...editingTool, name: e.target.value })} />
              </div>
              <div>
                <Label>Model</Label>
                <InputField value={editingTool.model} onChange={(e) => setEditingTool({ ...editingTool, model: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <InputField value={editingTool.description || ""} onChange={(e) => setEditingTool({ ...editingTool, description: e.target.value })} />
            </div>
            <div>
              <Label>{t('admin.adminAISettings.systemPromptControlsTheAi')}</Label>
              <TextArea
                value={editingTool.system_prompt}
                onChange={(e) => setEditingTool({ ...editingTool, system_prompt: e.target.value })}
                rows={6}
                className="font-mono text-sm"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Temperature ({editingTool.temperature})</Label>
                <input type="range" min="0" max="2" step="0.1" value={editingTool.temperature}
                  onChange={(e) => setEditingTool({ ...editingTool, temperature: parseFloat(e.target.value) })}
                  className="w-full" />
              </div>
              <div>
                <Label>Max Tokens</Label>
                <InputField type="number" value={editingTool.max_tokens} onChange={(e) => setEditingTool({ ...editingTool, max_tokens: parseInt(e.target.value) })} />
              </div>
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editingTool.in_library_only} onChange={(e) => setEditingTool({ ...editingTool, in_library_only: e.target.checked })} className="rounded" />
                In-library only
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editingTool.requires_auth} onChange={(e) => setEditingTool({ ...editingTool, requires_auth: e.target.checked })} className="rounded" />
                Requires authentication
              </label>
            </div>
            <div className="flex gap-2">
              <PrimaryButton onClick={saveToolPrompt} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
                Save Tool
              </PrimaryButton>
              <button onClick={() => setEditingTool(null)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark">Cancel</button>
            </div>
          </div>
        </SectionCard>
      )}

      {aiTools.map((tool) => (
        <SectionCard key={tool.tool_id}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bot className="h-5 w-5 text-lsc-orange" />
              <div>
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">{tool.name}</h4>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 font-mono">{tool.tool_id}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs ${tool.enabled ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"}`}>
                {tool.enabled ? "Active" : "Disabled"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleTool(tool.tool_id, !tool.enabled)}
                className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                title={tool.enabled ? "Disable" : "Enable"}
              >
                {tool.enabled ? <ToggleRight className="h-5 w-5 text-green-600" /> : <ToggleLeft className="h-5 w-5 text-lsc-dark/40 dark:text-lsc-cream/60" />}
              </button>
              <button
                onClick={() => setEditingTool(tool)}
                className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                title="Edit"
              >
                <Edit3 className="h-4 w-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
          </div>
          <div className="mt-2 grid md:grid-cols-4 gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            <div><span className="font-medium">Model:</span> <span className="font-mono">{tool.model}</span></div>
            <div><span className="font-medium">Temp:</span> {tool.temperature}</div>
            <div><span className="font-medium">Max Tokens:</span> {tool.max_tokens}</div>
            <div><span className="font-medium">Usage:</span> {tool.usage_count} chats</div>
          </div>
          {tool.description && (
            <p className="mt-2 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{tool.description}</p>
          )}
        </SectionCard>
      ))}

      {aiTools.length === 0 && (
        <SectionCard>
          <p className="text-center text-lsc-dark/50 dark:text-lsc-cream/50 py-8">
            No AI tools configured yet. Create tools using the AI Tools API.
          </p>
        </SectionCard>
      )}
    </div>
  );

  const renderGuardrailsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Content Guardrails</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminAISettings.setBoundariesForWhatAi')}</p>
        </div>
        <PrimaryButton onClick={() => setEditingGuardrail({ name: "", rule_type: "blocked_topic", rule_config: { keywords: [], message: "I'm not able to discuss that topic." }, applies_to_tools: [], priority: 0, enabled: true })}>
          <Plus className="h-4 w-4" /> Add Guardrail
        </PrimaryButton>
      </div>

      {editingGuardrail && (
        <SectionCard className="border-2 border-lsc-orange">
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            {editingGuardrail.id ? "Edit Guardrail" : "New Guardrail"}
          </h4>
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Name</Label>
                <InputField value={editingGuardrail.name || ""} onChange={(e) => setEditingGuardrail({ ...editingGuardrail, name: e.target.value })} placeholder={t('placeholder.adminAISettings.egBlockPoliticalTopics')} />
              </div>
              <div>
                <Label>Rule Type</Label>
                <select
                  value={editingGuardrail.rule_type || "blocked_topic"}
                  onChange={(e) => {
                    const newType = e.target.value;
                    const defaults: Record<string, Record<string, unknown>> = {
                      blocked_topic: { keywords: [], message: "I'm not able to discuss that topic." },
                      required_disclaimer: { text: t('admin.adminAISettings.thisIsAiGeneratedContent'), position: "append" },
                      content_filter: { max_length: 2000, block_urls: true, block_code: false },
                      response_prefix: { text: t('admin.adminAISettings.asALibraryAiAssistant') },
                    };
                    setEditingGuardrail({ ...editingGuardrail, rule_type: newType, rule_config: defaults[newType] || {} });
                  }}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                >
                  <option value="blocked_topic">Blocked Topic</option>
                  <option value="required_disclaimer">Required Disclaimer</option>
                  <option value="content_filter">Content Filter</option>
                  <option value="response_prefix">Response Prefix</option>
                </select>
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <InputField value={editingGuardrail.description || ""} onChange={(e) => setEditingGuardrail({ ...editingGuardrail, description: e.target.value })} placeholder={t('admin.adminAISettings.whatDoesThisGuardrailDo')} />
            </div>

            {editingGuardrail.rule_type === "blocked_topic" && (
              <>
                <div>
                  <Label>Blocked Keywords (comma-separated)</Label>
                  <InputField
                    value={((editingGuardrail.rule_config as Record<string, unknown>)?.keywords as string[] || []).join(", ")}
                    onChange={(e) => setEditingGuardrail({
                      ...editingGuardrail,
                      rule_config: { ...editingGuardrail.rule_config, keywords: e.target.value.split(",").map(k => k.trim()).filter(Boolean) }
                    })}
                    placeholder={t('placeholder.adminAISettings.politicsReligionViolence')}
                  />
                </div>
                <div>
                  <Label>{t('admin.adminAISettings.blockMessageShownToUser')}</Label>
                  <InputField
                    value={String((editingGuardrail.rule_config as Record<string, unknown>)?.message || "")}
                    onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, message: e.target.value } })}
                  />
                </div>
              </>
            )}

            {editingGuardrail.rule_type === "required_disclaimer" && (
              <>
                <div>
                  <Label>Disclaimer Text</Label>
                  <TextArea
                    value={String((editingGuardrail.rule_config as Record<string, unknown>)?.text || "")}
                    onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, text: e.target.value } })}
                    rows={2}
                  />
                </div>
                <div>
                  <Label>Position</Label>
                  <select
                    value={String((editingGuardrail.rule_config as Record<string, unknown>)?.position || "append")}
                    onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, position: e.target.value } })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                  >
                    <option value="prepend">Before response</option>
                    <option value="append">After response</option>
                  </select>
                </div>
              </>
            )}

            {editingGuardrail.rule_type === "content_filter" && (
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label>Max Response Length</Label>
                  <InputField type="number" value={Number((editingGuardrail.rule_config as Record<string, unknown>)?.max_length || 2000)}
                    onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, max_length: parseInt(e.target.value) } })} />
                </div>
                <label className="flex items-center gap-2 text-sm mt-6">
                  <input type="checkbox" checked={Boolean((editingGuardrail.rule_config as Record<string, unknown>)?.block_urls)}
                    onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, block_urls: e.target.checked } })} className="rounded" />
                  Block URLs in responses
                </label>
                <label className="flex items-center gap-2 text-sm mt-6">
                  <input type="checkbox" checked={Boolean((editingGuardrail.rule_config as Record<string, unknown>)?.block_code)}
                    onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, block_code: e.target.checked } })} className="rounded" />
                  Block code blocks
                </label>
              </div>
            )}

            {editingGuardrail.rule_type === "response_prefix" && (
              <div>
                <Label>{t('admin.adminAISettings.prefixTextAddedToStart')}</Label>
                <InputField
                  value={String((editingGuardrail.rule_config as Record<string, unknown>)?.text || "")}
                  onChange={(e) => setEditingGuardrail({ ...editingGuardrail, rule_config: { ...editingGuardrail.rule_config, text: e.target.value } })}
                />
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>{t('admin.adminAISettings.priorityLowerAppliedFirst')}</Label>
                <InputField type="number" value={editingGuardrail.priority || 0}
                  onChange={(e) => setEditingGuardrail({ ...editingGuardrail, priority: parseInt(e.target.value) })} />
              </div>
              <label className="flex items-center gap-2 text-sm mt-6">
                <input type="checkbox" checked={editingGuardrail.enabled !== false}
                  onChange={(e) => setEditingGuardrail({ ...editingGuardrail, enabled: e.target.checked })} className="rounded" />
                Enabled
              </label>
            </div>

            <div className="flex gap-2">
              <PrimaryButton onClick={saveGuardrail} disabled={saving || !editingGuardrail.name}>
                {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
                {editingGuardrail.id ? "Update" : "Create"}
              </PrimaryButton>
              <button onClick={() => setEditingGuardrail(null)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark">Cancel</button>
            </div>
          </div>
        </SectionCard>
      )}

      {guardrails.map((g) => (
        <SectionCard key={g.id}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className={`h-5 w-5 ${g.enabled ? "text-green-600" : "text-lsc-dark/30 dark:text-lsc-cream/60"}`} />
              <div>
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">{g.name}</h4>
                <span className="text-xs px-2 py-0.5 rounded-full bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                  {ruleTypeLabels[g.rule_type] || g.rule_type}
                </span>
              </div>
              {!g.enabled && <span className="text-xs text-red-500">Disabled</span>}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setEditingGuardrail(g)} className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700">
                <Edit3 className="h-4 w-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
              <DangerButton onClick={() => deleteGuardrail(g.id)}>
                <Trash2 className="h-4 w-4" />
              </DangerButton>
            </div>
          </div>
          {g.description && <p className="mt-2 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{g.description}</p>}
          <div className="mt-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/50 font-mono">
            Priority: {g.priority} | Config: {JSON.stringify(g.rule_config).slice(0, 100)}...
          </div>
        </SectionCard>
      ))}

      {guardrails.length === 0 && !editingGuardrail && (
        <SectionCard>
          <p className="text-center text-lsc-dark/50 dark:text-lsc-cream/50 py-8">
            No guardrails configured. Add guardrails to control AI behavior and protect patrons.
          </p>
        </SectionCard>
      )}
    </div>
  );

  const renderModelsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Model Allowlist</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminAISettings.controlWhichModelsLibrariansCan')}</p>
        </div>
        <PrimaryButton onClick={() => setEditingModel({ model_name: "", display_name: "", max_tokens_limit: 4000, allowed_temperature_min: 0, allowed_temperature_max: 1.5, enabled: true })}>
          <Plus className="h-4 w-4" /> Add Model
        </PrimaryButton>
      </div>

      {editingModel && (
        <SectionCard className="border-2 border-lsc-orange">
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            {editingModel.id ? "Edit Model" : "Add Model to Allowlist"}
          </h4>
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>{t('admin.adminAISettings.modelNameAsSeenIn')}</Label>
                <InputField value={editingModel.model_name || ""} onChange={(e) => setEditingModel({ ...editingModel, model_name: e.target.value })} placeholder={t('placeholder.adminAISettings.llama323b')} disabled={!!editingModel.id} />
              </div>
              <div>
                <Label>Display Name</Label>
                <InputField value={editingModel.display_name || ""} onChange={(e) => setEditingModel({ ...editingModel, display_name: e.target.value })} placeholder={t('placeholder.adminAISettings.llama323b1')} />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <InputField value={editingModel.description || ""} onChange={(e) => setEditingModel({ ...editingModel, description: e.target.value })} placeholder={t('admin.adminAISettings.goodForGeneralLibraryQueries')} />
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <Label>Max Tokens Limit</Label>
                <InputField type="number" value={editingModel.max_tokens_limit || 4000} onChange={(e) => setEditingModel({ ...editingModel, max_tokens_limit: parseInt(e.target.value) })} />
              </div>
              <div>
                <Label>Min Temperature</Label>
                <InputField type="number" value={editingModel.allowed_temperature_min || 0} onChange={(e) => setEditingModel({ ...editingModel, allowed_temperature_min: parseFloat(e.target.value) })} step="0.1" min="0" max="2" />
              </div>
              <div>
                <Label>Max Temperature</Label>
                <InputField type="number" value={editingModel.allowed_temperature_max || 1.5} onChange={(e) => setEditingModel({ ...editingModel, allowed_temperature_max: parseFloat(e.target.value) })} step="0.1" min="0" max="2" />
              </div>
            </div>
            <div className="flex gap-2">
              <PrimaryButton onClick={saveAllowedModel} disabled={saving || !editingModel.model_name}>
                {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
                {editingModel.id ? "Update" : "Add"}
              </PrimaryButton>
              <button onClick={() => setEditingModel(null)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark">Cancel</button>
            </div>
          </div>
        </SectionCard>
      )}

      <div className="grid gap-3">
        {allowedModels.map((m) => (
          <SectionCard key={m.id}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold font-mono text-lsc-dark dark:text-lsc-cream">{m.model_name}</h4>
                {m.display_name && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{m.display_name}</p>}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setEditingModel(m)} className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700">
                  <Edit3 className="h-4 w-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                </button>
                <DangerButton onClick={() => deleteAllowedModel(m.id)}><Trash2 className="h-4 w-4" /></DangerButton>
              </div>
            </div>
            <div className="mt-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
              Max tokens: {m.max_tokens_limit} | Temperature: {m.allowed_temperature_min} - {m.allowed_temperature_max}
              {m.description && ` | ${m.description}`}
            </div>
          </SectionCard>
        ))}
      </div>

      {allowedModels.length === 0 && !editingModel && (
        <SectionCard>
          <p className="text-center text-lsc-dark/50 dark:text-lsc-cream/50 py-8">
            No model allowlist configured. All installed Ollama models are currently available.
            Add models here to restrict which ones can be used.
          </p>
        </SectionCard>
      )}
    </div>
  );

  const renderLimitsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('admin.adminAISettings.usageLimitsByRole')}</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminAISettings.setDailyHourlyRequestLimits')}</p>
        </div>
        <PrimaryButton onClick={() => setEditingLimit({ role: "", daily_limit: 50, hourly_limit: 10, max_tokens_per_request: 2000, enabled: true })}>
          <Plus className="h-4 w-4" /> Add Limit
        </PrimaryButton>
      </div>

      {editingLimit && (
        <SectionCard className="border-2 border-lsc-orange">
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            {editingLimit.id ? "Edit Limit" : "New Usage Limit"}
          </h4>
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Role</Label>
                <select
                  value={editingLimit.role || ""}
                  onChange={(e) => setEditingLimit({ ...editingLimit, role: e.target.value })}
                  disabled={!!editingLimit.id}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
                >
                  <option value="">Select role...</option>
                  <option value="patron">Patron</option>
                  <option value="staff">Staff (Librarian)</option>
                  <option value="admin">Admin</option>
                  <option value="child">Child</option>
                </select>
              </div>
              <div>
                <Label>{t('admin.adminAISettings.maxTokensPerRequest')}</Label>
                <InputField type="number" value={editingLimit.max_tokens_per_request || 2000}
                  onChange={(e) => setEditingLimit({ ...editingLimit, max_tokens_per_request: parseInt(e.target.value) })} />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>{t('admin.adminAISettings.dailyLimitRequestsDay')}</Label>
                <InputField type="number" value={editingLimit.daily_limit || 50}
                  onChange={(e) => setEditingLimit({ ...editingLimit, daily_limit: parseInt(e.target.value) })} />
              </div>
              <div>
                <Label>{t('admin.adminAISettings.hourlyLimitRequestsHour')}</Label>
                <InputField type="number" value={editingLimit.hourly_limit || 10}
                  onChange={(e) => setEditingLimit({ ...editingLimit, hourly_limit: parseInt(e.target.value) })} />
              </div>
            </div>
            <div className="flex gap-2">
              <PrimaryButton onClick={saveUsageLimit} disabled={saving || !editingLimit.role}>
                {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
                {editingLimit.id ? "Update" : "Create"}
              </PrimaryButton>
              <button onClick={() => setEditingLimit(null)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark">Cancel</button>
            </div>
          </div>
        </SectionCard>
      )}

      <div className="grid gap-3">
        {usageLimits.map((l) => (
          <SectionCard key={l.id}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">{l.role}</h4>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {l.daily_limit} requests/day | {l.hourly_limit} requests/hour | {l.max_tokens_per_request} max tokens
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setEditingLimit(l)} className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700">
                  <Edit3 className="h-4 w-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                </button>
                <DangerButton onClick={() => deleteUsageLimit(l.id)}><Trash2 className="h-4 w-4" /></DangerButton>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>

      {usageLimits.length === 0 && !editingLimit && (
        <SectionCard>
          <p className="text-center text-lsc-dark/50 dark:text-lsc-cream/50 py-8">
            No usage limits configured. All roles have unlimited AI access.
            Add limits to control costs and prevent abuse.
          </p>
        </SectionCard>
      )}
    </div>
  );

  const renderConfigTab = () => (
    <div className="space-y-6">
      <SectionCard>
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-lsc-orange" /> Meeting Brief Configuration
        </h3>
        <div className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="ai-model-select">Model</Label>
              <select
                id="ai-model-select"
                value={String(briefConfig.model || "")}
                onChange={(e) => setBriefConfig({ ...briefConfig, model: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
              >
                {ollamaStatus?.models?.map((m) => (<option key={m.name} value={m.name}>{m.name}</option>))}
                <option value="llama3.2:3b">llama3.2:3b (default)</option>
              </select>
            </div>
            <div>
              <Label>Temperature ({Number(briefConfig.temperature || 0.7)})</Label>
              <input type="range" min="0" max="1" step="0.1" value={Number(briefConfig.temperature || 0.7)}
                onChange={(e) => setBriefConfig({ ...briefConfig, temperature: parseFloat(e.target.value) })} className="w-full" />
            </div>
            <div>
              <Label>Max Tokens</Label>
              <InputField type="number" value={Number(briefConfig.max_tokens || 2000)}
                onChange={(e) => setBriefConfig({ ...briefConfig, max_tokens: parseInt(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>System Prompt</Label>
            <TextArea value={String(briefConfig.system_prompt || "")} onChange={(e) => setBriefConfig({ ...briefConfig, system_prompt: e.target.value })} rows={3} />
          </div>
          <div>
            <Label>Brief Prompt Template</Label>
            <TextArea value={String(briefConfig.brief_prompt_template || "")} onChange={(e) => setBriefConfig({ ...briefConfig, brief_prompt_template: e.target.value })} rows={5} className="font-mono text-sm" />
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              Available placeholders: {"{title}"}, {"{meeting_type}"}, {"{date}"}, {"{description}"}, {"{agenda_items}"}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={briefConfig.enabled !== false} onChange={(e) => setBriefConfig({ ...briefConfig, enabled: e.target.checked })} className="rounded" />
            Enable AI brief generation
          </label>
          <PrimaryButton onClick={() => saveConfig("meeting_brief", briefConfig)} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
            Save Configuration
          </PrimaryButton>
        </div>
      </SectionCard>
    </div>
  );

  const renderTestTab = () => (
    <SectionCard>
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
        <TestTube className="h-5 w-5 text-purple-500" /> Test Generation
      </h3>
      <div className="space-y-4">
        <div>
          <Label>Test Prompt</Label>
          <TextArea value={testPrompt} onChange={(e) => setTestPrompt(e.target.value)} rows={3} placeholder={t('admin.adminAISettings.enterATestPrompt')} />
        </div>
        <div>
          <Label>{t('admin.adminAISettings.systemPromptOverrideOptional')}</Label>
          <TextArea value={testSystemPrompt} onChange={(e) => setTestSystemPrompt(e.target.value)} rows={2} placeholder={t('admin.adminAISettings.leaveEmptyToUseConfigured')} />
        </div>
        <button
          onClick={runTest}
          disabled={testing || !ollamaStatus?.connected}
          className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
        >
          {testing ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <TestTube className="h-4 w-4" />}
          Run Test
        </button>
        {testResult && (
          <div className={`p-4 rounded-xl ${testResult.success ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800" : "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"}`}>
            {testResult.success ? (
              <>
                <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-2">
                  <CheckCircle className="h-4 w-4" />
                  <span className="font-medium">Generation successful</span>
                  <span className="text-sm text-green-600 dark:text-green-400">({testResult.model}, {testResult.generation_time_ms}ms)</span>
                </div>
                <p className="text-lsc-dark dark:text-lsc-cream/80 whitespace-pre-wrap text-sm">{testResult.response}</p>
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
    </SectionCard>
  );

  const renderAuditTab = () => (
    <div className="space-y-6">
      {usageSummary && (
        <SectionCard>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Last {usageSummary.period_days} Days Summary</h3>
          <div className="grid md:grid-cols-5 gap-3">
            <StatCard value={usageSummary.total_requests} label="Total Requests" color="default" />
            <StatCard value={usageSummary.successful} label="Successful" color="green" />
            <StatCard value={usageSummary.blocked} label="Blocked" color="orange" />
            <StatCard value={usageSummary.failed} label="Failed" color="red" />
            <StatCard value={`${usageSummary.block_rate}%`} label="Block Rate" color="blue" />
          </div>
          {Object.keys(usageSummary.tool_usage).length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Per-Tool Breakdown</p>
              <div className="grid md:grid-cols-3 gap-2">
                {Object.entries(usageSummary.tool_usage).map(([tid, data]) => (
                  <div key={tid} className="bg-lsc-cream dark:bg-earth-700 rounded-lg p-3 text-sm">
                    <p className="font-mono font-semibold text-lsc-dark dark:text-lsc-cream">{tid}</p>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{data.total} requests | {data.blocked} blocked | {data.tokens} tokens</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SectionCard>
      )}

      <SectionCard>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Recent AI Usage</h3>
          <button onClick={fetchAuditData} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark flex items-center gap-1">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lsc-border dark:border-earth-700 text-left">
                <th className="pb-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Time</th>
                <th className="pb-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Tool</th>
                <th className="pb-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Model</th>
                <th className="pb-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Status</th>
                <th className="pb-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Speed</th>
                <th className="pb-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Prompt</th>
              </tr>
            </thead>
            <tbody>
              {usageLogs.map((log) => (
                <tr key={log.id} className="border-b border-lsc-border/50 dark:border-earth-700/50">
                  <td className="py-2 text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                    {log.created_at ? new Date(log.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="py-2 font-mono text-lsc-dark dark:text-lsc-cream">{log.tool_id || "—"}</td>
                  <td className="py-2 font-mono text-lsc-dark/70 dark:text-lsc-cream/70">{log.model_used || "—"}</td>
                  <td className="py-2">
                    {log.was_blocked ? (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300">Blocked</span>
                    ) : log.success ? (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">OK</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">Error</span>
                    )}
                  </td>
                  <td className="py-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    {log.generation_time_ms ? `${(log.generation_time_ms / 1000).toFixed(1)}s` : "—"}
                  </td>
                  <td className="py-2 text-lsc-dark/60 dark:text-lsc-cream/60 max-w-xs truncate" title={log.prompt_preview || "—"}>
                    {log.prompt_preview || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {usageLogs.length === 0 && (
            <p className="text-center text-lsc-dark/50 dark:text-lsc-cream/50 py-8">{t('admin.adminAISettings.noAiUsageLoggedYet')}</p>
          )}
        </div>
      </SectionCard>
    </div>
  );

  const tabContent: Record<TabId, () => React.ReactNode> = {
    status: renderStatusTab,
    tools: renderToolsTab,
    guardrails: renderGuardrailsTab,
    models: renderModelsTab,
    limits: renderLimitsTab,
    config: renderConfigTab,
    test: renderTestTab,
    audit: renderAuditTab,
  };

  return (
    <AdminShell
      title="Ollama AI Controls"
      subtitle={t('admin.adminAISettings.fullAdminControlsForAi')}
      icon={<Settings className="h-8 w-8" />}
      loading={loading}
      maxWidth="max-w-6xl"
    >
      {/* Tab Navigation */}
      <div className="mb-6 border-b border-lsc-border dark:border-earth-700 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === id
                  ? "border-lsc-orange text-lsc-orange"
                  : "border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-lsc-border"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {tabContent[activeTab]()}
    </AdminShell>
  );
}
