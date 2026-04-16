import * as Sentry from "@sentry/browser"
import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Settings, Cpu, Sparkles, TestTube,
  Shield, Bot, Gauge, ScrollText
} from "lucide-react";
import api from "../api/api";
import toast from "react-hot-toast";
import { AdminShell } from "../components/shells";
import { useTranslation } from '@/i18n'
import type {
  OllamaStatus, AIConfig, AIStats, TestResult,
  Guardrail, AllowedModel, UsageLimit, AITool,
  UsageLogEntry, UsageSummary, TabId,
} from "../components/admin/ai-settings/types"
import { StatusTab } from "../components/admin/ai-settings/StatusTab"
import { ToolsTab } from "../components/admin/ai-settings/ToolsTab"
import { GuardrailsTab } from "../components/admin/ai-settings/GuardrailsTab"
import { ModelsTab } from "../components/admin/ai-settings/ModelsTab"
import { LimitsTab } from "../components/admin/ai-settings/LimitsTab"
import { ConfigTab } from "../components/admin/ai-settings/ConfigTab"
import { TestTab } from "../components/admin/ai-settings/TestTab"
import { AuditTab } from "../components/admin/ai-settings/AuditTab"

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

export default function AdminAISettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>("status");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [, setConfigs] = useState<AIConfig[]>([]);
  const [stats, setStats] = useState<AIStats | null>(null);
  const [briefConfig, setBriefConfig] = useState<Record<string, unknown>>({});
  const [ollamaConfig, setOllamaConfig] = useState<Record<string, unknown>>({});

  const [testPrompt, setTestPrompt] = useState("Write a brief summary about library board meetings.");
  const [testSystemPrompt, setTestSystemPrompt] = useState("");
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testing, setTesting] = useState(false);

  const [pullModelName, setPullModelName] = useState("");
  const [pulling, setPulling] = useState(false);
  const pullRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [guardrails, setGuardrails] = useState<Guardrail[]>([]);
  const [allowedModels, setAllowedModels] = useState<AllowedModel[]>([]);
  const [usageLimits, setUsageLimits] = useState<UsageLimit[]>([]);
  const [aiTools, setAiTools] = useState<AITool[]>([]);
  const [usageLogs, setUsageLogs] = useState<UsageLogEntry[]>([]);
  const [usageSummary, setUsageSummary] = useState<UsageSummary | null>(null);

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

  const tabContent: Record<TabId, () => React.ReactNode> = {
    status: () => (
      <StatusTab
        ollamaStatus={ollamaStatus}
        stats={stats}
        ollamaConfig={ollamaConfig}
        setOllamaConfig={setOllamaConfig}
        pullModelName={pullModelName}
        setPullModelName={setPullModelName}
        pulling={pulling}
        saving={saving}
        onPullModel={pullModel}
        onRefresh={fetchCoreData}
        onSaveConfig={saveConfig}
        formatBytes={formatBytes}
      />
    ),
    tools: () => (
      <ToolsTab
        aiTools={aiTools}
        editingTool={editingTool}
        setEditingTool={setEditingTool}
        saving={saving}
        onToggleTool={toggleTool}
        onSaveToolPrompt={saveToolPrompt}
      />
    ),
    guardrails: () => (
      <GuardrailsTab
        guardrails={guardrails}
        editingGuardrail={editingGuardrail}
        setEditingGuardrail={setEditingGuardrail}
        saving={saving}
        onSaveGuardrail={saveGuardrail}
        onDeleteGuardrail={deleteGuardrail}
      />
    ),
    models: () => (
      <ModelsTab
        allowedModels={allowedModels}
        editingModel={editingModel}
        setEditingModel={setEditingModel}
        saving={saving}
        onSaveAllowedModel={saveAllowedModel}
        onDeleteAllowedModel={deleteAllowedModel}
      />
    ),
    limits: () => (
      <LimitsTab
        usageLimits={usageLimits}
        editingLimit={editingLimit}
        setEditingLimit={setEditingLimit}
        saving={saving}
        onSaveUsageLimit={saveUsageLimit}
        onDeleteUsageLimit={deleteUsageLimit}
      />
    ),
    config: () => (
      <ConfigTab
        briefConfig={briefConfig}
        setBriefConfig={setBriefConfig}
        ollamaStatus={ollamaStatus}
        saving={saving}
        onSaveConfig={saveConfig}
      />
    ),
    test: () => (
      <TestTab
        testPrompt={testPrompt}
        setTestPrompt={setTestPrompt}
        testSystemPrompt={testSystemPrompt}
        setTestSystemPrompt={setTestSystemPrompt}
        testResult={testResult}
        testing={testing}
        ollamaStatus={ollamaStatus}
        onRunTest={runTest}
      />
    ),
    audit: () => (
      <AuditTab
        usageLogs={usageLogs}
        usageSummary={usageSummary}
        onRefresh={fetchAuditData}
      />
    ),
  };

  return (
    <AdminShell
      title="Ollama AI Controls"
      subtitle={t('admin.adminAISettings.fullAdminControlsForAi')}
      icon={<Settings className="h-8 w-8" />}
      loading={loading}
      maxWidth="max-w-6xl"
    >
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

      {tabContent[activeTab]()}
    </AdminShell>
  );
}
