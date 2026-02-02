import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  Target, Plus, Edit2, Trash2, Save, X, Upload, Download,
  Star, Image, FileText, Eye, EyeOff, Sparkles,
  Award, Clock, Building2, Users, Layers, Copy, MessageCircle, GripVertical
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import StrategicComments, { CommentCountBadge } from "../components/StrategicComments";
import RichTextEditor, { RichTextDisplay } from "../components/RichTextEditor";

interface TimelineEvent {
  year: number;
  title: string;
  description?: string;
  image_url?: string;
}

interface Milestone {
  id?: number;
  plan_id?: number;
  title: string;
  description?: string;
  achieved_date?: string;
  celebration_text?: string;
  impact_story?: string;
  photo_url?: string;
  is_public: boolean;
  is_featured: boolean;
  display_order: number;
  milestone_type: string;
}

interface Goal {
  id?: number;
  title: string;
  description?: string;
  public_description?: string;
  category?: string;
  department?: string;
  target_date?: string;
  progress: number;
  status: string;
  priority: number;
  is_public: boolean;
  staff_can_update: boolean;
  metrics?: { name: string; current: number; target: number; unit?: string }[];
  comment_count?: number;
  display_order?: number;
}

interface TemplateMetric {
  name: string;
  unit?: string;
  target_placeholder?: string;
}

interface GoalTemplate {
  id?: number;
  name: string;
  description?: string;
  category?: string;
  suggested_timeline_months?: number;
  default_metrics: TemplateMetric[];
  is_system_template: boolean;
}

interface Plan {
  id?: number;
  title: string;
  description?: string;
  period_start: string;
  period_end: string;
  mission?: string;
  vision?: string;
  values: string[];
  status: string;
  hero_image_url?: string;
  story_intro?: string;
  history_timeline: TimelineEvent[];
  goals?: Goal[];
  milestones?: Milestone[];
}

const tabs = [
  { id: "plan", label: "Plan Details", icon: Target },
  { id: "goals", label: "Goals", icon: FileText },
  { id: "milestones", label: "Milestones", icon: Award },
  { id: "templates", label: "Templates", icon: Layers },
  { id: "history", label: "History Timeline", icon: Clock },
  { id: "import", label: "Import/Export", icon: Upload },
];

const statusOptions = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

const milestoneTypes = [
  { value: "achievement", label: "Achievement" },
  { value: "anniversary", label: "Anniversary" },
  { value: "event", label: "Event" },
  { value: "launch", label: "Launch" },
];

export default function StrategicAdminPage() {
  const { user } = useAuth();
  const isAdmin = user && ["ADMIN", "SUPER_ADMIN"].includes(user.role);

  const [activeTab, setActiveTab] = useState("plan");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);

  // Form states
  const [planForm, setPlanForm] = useState<Plan>({
    title: "",
    description: "",
    period_start: "",
    period_end: "",
    mission: "",
    vision: "",
    values: [],
    status: "draft",
    hero_image_url: "",
    story_intro: "",
    history_timeline: [],
  });
  const [newValue, setNewValue] = useState("");

  // Goals
  const [goals, setGoals] = useState<Goal[]>([]);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [viewingGoalId, setViewingGoalId] = useState<number | null>(null);

  // Milestones
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);

  // Timeline
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [editingEventIndex, setEditingEventIndex] = useState<number | null>(null);

  // Import
  const [importJson, setImportJson] = useState("");

  // Templates
  const [templates, setTemplates] = useState<GoalTemplate[]>([]);
  const [editingTemplate, setEditingTemplate] = useState<GoalTemplate | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [newMetric, setNewMetric] = useState<TemplateMetric>({ name: "", unit: "", target_placeholder: "" });

  // Delete confirmations
  const [deleteGoalConfirm, setDeleteGoalConfirm] = useState<{ id: number; title: string } | null>(null);
  const [deleteMilestoneConfirm, setDeleteMilestoneConfirm] = useState<{ id: number; title: string } | null>(null);
  const [deleteTemplateConfirm, setDeleteTemplateConfirm] = useState<{ id: number; name: string } | null>(null);

  // Drag and drop state
  const [draggedGoalId, setDraggedGoalId] = useState<number | null>(null);
  const [dragOverGoalId, setDragOverGoalId] = useState<number | null>(null);

  // Drag and drop handlers for goals
  const handleDragStart = useCallback((e: React.DragEvent, goalId: number) => {
    setDraggedGoalId(goalId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", goalId.toString());
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, goalId: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (draggedGoalId !== goalId) {
      setDragOverGoalId(goalId);
    }
  }, [draggedGoalId]);

  const handleDragLeave = useCallback(() => {
    setDragOverGoalId(null);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, targetGoalId: number) => {
    e.preventDefault();
    setDragOverGoalId(null);

    if (!draggedGoalId || draggedGoalId === targetGoalId || !plan?.id) {
      setDraggedGoalId(null);
      return;
    }

    // Find indices
    const draggedIndex = goals.findIndex(g => g.id === draggedGoalId);
    const targetIndex = goals.findIndex(g => g.id === targetGoalId);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedGoalId(null);
      return;
    }

    // Reorder goals locally
    const newGoals = [...goals];
    const [removed] = newGoals.splice(draggedIndex, 1);
    newGoals.splice(targetIndex, 0, removed);
    setGoals(newGoals);

    // Save to backend
    try {
      const goalIds = newGoals.map(g => g.id!);
      await api.put(`/api/v1/strategic/plans/${plan.id}/goals/reorder`, { goal_ids: goalIds });
      toast.success("Goals reordered");
    } catch (_err) {
      // Revert on error
      fetchPlanDetails(plan.id);
      toast.error("Failed to reorder goals");
    }

    setDraggedGoalId(null);
  }, [draggedGoalId, goals, plan?.id]);

  const handleDragEnd = useCallback(() => {
    setDraggedGoalId(null);
    setDragOverGoalId(null);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    fetchPlans();
    fetchTemplates();
  }, [isAdmin]);

  useEffect(() => {
    if (selectedPlanId) {
      fetchPlanDetails(selectedPlanId);
    }
  }, [selectedPlanId]);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/v1/strategic/plans");
      setPlans(res);
      if (res.length > 0) {
        const active = res.find((p: Plan) => p.status === "active") || res[0];
        setSelectedPlanId(active.id!);
      }
    } catch (_err) {
      console.error(_err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlanDetails = async (planId: number) => {
    try {
      const [planRes, milestonesRes] = await Promise.all([
        api.get(`/api/v1/strategic/plans/${planId}`),
        api.get(`/api/v1/strategic/plans/${planId}/milestones?include_private=true`),
      ]);
      setPlan(planRes);
      setPlanForm({
        ...planRes,
        period_start: planRes.period_start?.split("T")[0] || "",
        period_end: planRes.period_end?.split("T")[0] || "",
        values: planRes.values || [],
        history_timeline: planRes.history_timeline || [],
      });
      setGoals(planRes.goals || []);
      setMilestones(milestonesRes || []);
    } catch (_err) {
      console.error(_err);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await api.get("/api/v1/strategic/templates");
      setTemplates(res);
    } catch (_err) {
      console.error(_err);
    }
  };

  const savePlan = async () => {
    setSaving(true);
    try {
      if (plan?.id) {
        await api.put(`/api/v1/strategic/plans/${plan.id}`, planForm);
        toast.success("Plan updated");
      } else {
        const res = await api.post("/api/v1/strategic/plans", planForm);
        setSelectedPlanId(res.id);
        toast.success("Plan created");
      }
      fetchPlans();
    } catch (_err) {
      toast.error("Failed to save plan");
    } finally {
      setSaving(false);
    }
  };

  const createNewPlan = () => {
    setPlan(null);
    setSelectedPlanId(null);
    setPlanForm({
      title: "",
      description: "",
      period_start: "",
      period_end: "",
      mission: "",
      vision: "",
      values: [],
      status: "draft",
      hero_image_url: "",
      story_intro: "",
      history_timeline: [],
    });
    setGoals([]);
    setMilestones([]);
    setActiveTab("plan");
  };

  const addValue = () => {
    if (newValue.trim()) {
      setPlanForm({ ...planForm, values: [...planForm.values, newValue.trim()] });
      setNewValue("");
    }
  };

  const removeValue = (index: number) => {
    setPlanForm({
      ...planForm,
      values: planForm.values.filter((_, i) => i !== index),
    });
  };

  // Goal operations
  const openGoalModal = (goal?: Goal) => {
    setEditingGoal(goal || {
      title: "",
      description: "",
      public_description: "",
      category: "",
      department: "",
      target_date: "",
      progress: 0,
      status: "not_started",
      priority: 3,
      is_public: true,
      staff_can_update: false,
      metrics: [],
    });
    setShowGoalModal(true);
  };

  const saveGoal = async () => {
    if (!editingGoal || !plan?.id) return;
    try {
      if (editingGoal.id) {
        await api.put(`/api/v1/strategic/goals/${editingGoal.id}`, editingGoal);
        toast.success("Goal updated");
      } else {
        await api.post(`/api/v1/strategic/plans/${plan.id}/goals`, editingGoal);
        toast.success("Goal created");
      }
      setShowGoalModal(false);
      fetchPlanDetails(plan.id);
    } catch (_err) {
      toast.error("Failed to save goal");
    }
  };

  const deleteGoal = async (goalId: number) => {
    try {
      await api.delete(`/api/v1/strategic/goals/${goalId}`);
      toast.success("Goal deleted");
      setDeleteGoalConfirm(null);
      if (plan?.id) fetchPlanDetails(plan.id);
    } catch (_err) {
      toast.error("Failed to delete goal");
    }
  };

  // Milestone operations
  const openMilestoneModal = (milestone?: Milestone) => {
    setEditingMilestone(milestone || {
      title: "",
      description: "",
      achieved_date: "",
      celebration_text: "",
      impact_story: "",
      photo_url: "",
      is_public: true,
      is_featured: false,
      display_order: milestones.length,
      milestone_type: "achievement",
    });
    setShowMilestoneModal(true);
  };

  const saveMilestone = async () => {
    if (!editingMilestone || !plan?.id) return;
    try {
      if (editingMilestone.id) {
        await api.put(`/api/v1/strategic/milestones/${editingMilestone.id}`, editingMilestone);
        toast.success("Milestone updated");
      } else {
        await api.post(`/api/v1/strategic/plans/${plan.id}/milestones`, editingMilestone);
        toast.success("Milestone created");
      }
      setShowMilestoneModal(false);
      fetchPlanDetails(plan.id);
    } catch (_err) {
      toast.error("Failed to save milestone");
    }
  };

  const deleteMilestone = async (milestoneId: number) => {
    try {
      await api.delete(`/api/v1/strategic/milestones/${milestoneId}`);
      toast.success("Milestone deleted");
      setDeleteMilestoneConfirm(null);
      if (plan?.id) fetchPlanDetails(plan.id);
    } catch (_err) {
      toast.error("Failed to delete milestone");
    }
  };

  // Template operations
  const openTemplateModal = (template?: GoalTemplate) => {
    setEditingTemplate(template || {
      name: "",
      description: "",
      category: "",
      suggested_timeline_months: 12,
      default_metrics: [],
      is_system_template: false,
    });
    setShowTemplateModal(true);
  };

  const saveTemplate = async () => {
    if (!editingTemplate) return;
    try {
      if (editingTemplate.id) {
        await api.put(`/api/v1/strategic/templates/${editingTemplate.id}`, editingTemplate);
        toast.success("Template updated");
      } else {
        await api.post("/api/v1/strategic/templates", editingTemplate);
        toast.success("Template created");
      }
      setShowTemplateModal(false);
      fetchTemplates();
    } catch (_err) {
      toast.error("Failed to save template");
    }
  };

  const deleteTemplate = async (templateId: number) => {
    try {
      await api.delete(`/api/v1/strategic/templates/${templateId}`);
      toast.success("Template deleted");
      setDeleteTemplateConfirm(null);
      fetchTemplates();
    } catch (_err) {
      toast.error("Failed to delete template");
    }
  };

  const seedTemplates = async () => {
    try {
      const res = await api.post("/api/v1/strategic/templates/seed");
      toast.success(`${res.created} templates seeded`);
      fetchTemplates();
    } catch (_err) {
      toast.error("Failed to seed templates");
    }
  };

  const addTemplateMetric = () => {
    if (!editingTemplate || !newMetric.name.trim()) return;
    setEditingTemplate({
      ...editingTemplate,
      default_metrics: [...editingTemplate.default_metrics, { ...newMetric }],
    });
    setNewMetric({ name: "", unit: "", target_placeholder: "" });
  };

  const removeTemplateMetric = (index: number) => {
    if (!editingTemplate) return;
    setEditingTemplate({
      ...editingTemplate,
      default_metrics: editingTemplate.default_metrics.filter((_, i) => i !== index),
    });
  };

  const createGoalFromTemplate = (template: GoalTemplate) => {
    // Calculate target date based on suggested timeline
    const targetDate = new Date();
    if (template.suggested_timeline_months) {
      targetDate.setMonth(targetDate.getMonth() + template.suggested_timeline_months);
    }

    // Convert template metrics to goal metrics
    const metrics = template.default_metrics.map(m => ({
      name: m.name,
      current: 0,
      target: m.target_placeholder ? parseFloat(m.target_placeholder) || 0 : 0,
      unit: m.unit || "",
    }));

    setEditingGoal({
      title: template.name,
      description: template.description || "",
      public_description: "",
      category: template.category || "",
      department: "",
      target_date: targetDate.toISOString().split("T")[0],
      progress: 0,
      status: "not_started",
      priority: 3,
      is_public: true,
      staff_can_update: false,
      metrics,
    });
    setShowTemplateSelector(false);
    setShowGoalModal(true);
  };

  // Timeline operations
  const addTimelineEvent = () => {
    setEditingEvent({ year: new Date().getFullYear(), title: "", description: "", image_url: "" });
    setEditingEventIndex(null);
  };

  const editTimelineEvent = (index: number) => {
    const event = planForm.history_timeline[index];
    if (event) {
      setEditingEvent(event);
      setEditingEventIndex(index);
    }
  };

  const saveTimelineEvent = () => {
    if (!editingEvent) return;
    const timeline = [...planForm.history_timeline];
    if (editingEventIndex !== null) {
      timeline[editingEventIndex] = editingEvent;
    } else {
      timeline.push(editingEvent);
      timeline.sort((a, b) => a.year - b.year);
    }
    setPlanForm({ ...planForm, history_timeline: timeline });
    setEditingEvent(null);
    setEditingEventIndex(null);
  };

  const deleteTimelineEvent = (index: number) => {
    setPlanForm({
      ...planForm,
      history_timeline: planForm.history_timeline.filter((_, i) => i !== index),
    });
  };

  // Import/Export
  const exportPlan = async () => {
    if (!plan?.id) return;
    try {
      const res = await api.get(`/api/v1/strategic/plans/${plan.id}/export`);
      const blob = new Blob([JSON.stringify(res, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `strategic-plan-${plan.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Plan exported");
    } catch (_err) {
      toast.error("Failed to export");
    }
  };

  const importPlan = async () => {
    try {
      const data = JSON.parse(importJson);
      await api.post("/api/v1/strategic/import", data);
      toast.success("Plan imported");
      setImportJson("");
      fetchPlans();
    } catch (_err) {
      toast.error("Failed to import - check JSON format");
    }
  };

  if (!isAdmin) {
    return (
      <div className="container mx-auto py-8 px-4 text-center">
        <Target className="h-16 w-16 text-lsc-border mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Access Denied</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">Admin access required.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-1/3"></div>
          <div className="h-64 bg-lsc-cream dark:bg-lsc-brown rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
            <Target className="h-8 w-8 text-lsc-orange" />
            Strategic Plan Management
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            Create and manage your library's strategic plan
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedPlanId || ""}
            onChange={(e) => setSelectedPlanId(Number(e.target.value))}
            className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.status})
              </option>
            ))}
          </select>
          <button
            onClick={createNewPlan}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange"
          >
            <Plus className="h-5 w-5" /> New Plan
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-lsc-border dark:border-earth-700 mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? "text-lsc-orange border-b-2 border-lsc-600"
                : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border"
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Plan Details Tab */}
      {activeTab === "plan" && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow p-6 space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Plan Title *
              </label>
              <input
                type="text"
                value={planForm.title}
                onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                placeholder="2025-2028 Strategic Plan"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Status
              </label>
              <select
                value={planForm.status}
                onChange={(e) => setPlanForm({ ...planForm, status: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Period Start *
              </label>
              <input
                type="date"
                value={planForm.period_start}
                onChange={(e) => setPlanForm({ ...planForm, period_start: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Period End *
              </label>
              <input
                type="date"
                value={planForm.period_end}
                onChange={(e) => setPlanForm({ ...planForm, period_end: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
              Description
            </label>
            <textarea
              value={planForm.description || ""}
              onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              placeholder="Brief description of this strategic plan..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
              <Building2 className="h-4 w-4 inline mr-1" />
              Mission Statement
            </label>
            <textarea
              value={planForm.mission || ""}
              onChange={(e) => setPlanForm({ ...planForm, mission: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              placeholder="The library's purpose and core mission..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
              <Sparkles className="h-4 w-4 inline mr-1" />
              Vision Statement
            </label>
            <textarea
              value={planForm.vision || ""}
              onChange={(e) => setPlanForm({ ...planForm, vision: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              placeholder="Where the library is heading..."
            />
          </div>

          {/* Core Values */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Core Values
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {planForm.values.map((value, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-dark dark:text-lsc-orange-light/50 rounded-full flex items-center gap-2"
                >
                  {value}
                  <button onClick={() => removeValue(i)} className="text-lsc-orange hover:text-lsc-orange800">
                    <X className="h-4 w-4" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addValue()}
                placeholder="Add a value..."
                className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              />
              <button
                onClick={addValue}
                className="px-4 py-2 bg-lsc-cream dark:bg-lsc-brown rounded-2xl hover:bg-lsc-border dark:hover:bg-lsc-cream0"
              >
                Add
              </button>
            </div>
          </div>

          {/* Public Display Settings */}
          <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
            <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Public Display Settings
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                  <Image className="h-4 w-4 inline mr-1" />
                  Hero Image URL
                </label>
                <input
                  type="text"
                  value={planForm.hero_image_url || ""}
                  onChange={(e) => setPlanForm({ ...planForm, hero_image_url: e.target.value })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  placeholder="/images/history/library-modern.jpg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                  <FileText className="h-4 w-4 inline mr-1" />
                  Story Introduction
                </label>
                <textarea
                  value={planForm.story_intro || ""}
                  onChange={(e) => setPlanForm({ ...planForm, story_intro: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  placeholder="Tell the story of your library for the public 'Our Story' page..."
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <button
              onClick={savePlan}
              disabled={saving || !planForm.title || !planForm.period_start || !planForm.period_end}
              className="flex items-center gap-2 px-6 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange disabled:opacity-50"
            >
              <Save className="h-5 w-5" />
              {saving ? "Saving..." : "Save Plan"}
            </button>
          </div>
        </div>
      )}

      {/* Goals Tab */}
      {activeTab === "goals" && plan?.id && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
            <div>
              <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Strategic Goals</h2>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                Drag goals to reorder them
              </p>
            </div>
            <div className="flex gap-2">
              {templates.length > 0 && (
                <button
                  onClick={() => setShowTemplateSelector(true)}
                  className="flex items-center gap-2 px-3 py-1.5 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-2xl text-sm hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                >
                  <Copy className="h-4 w-4" /> From Template
                </button>
              )}
              <button
                onClick={() => openGoalModal()}
                className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange text-white rounded-2xl text-sm hover:bg-lsc-orange"
              >
                <Plus className="h-4 w-4" /> Add Goal
              </button>
            </div>
          </div>
          <div className="divide-y divide-lsc-border dark:divide-earth-700">
            {goals.length === 0 ? (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/80">
                No goals yet. Add your first strategic goal.
              </div>
            ) : (
              goals.map((goal) => (
                <div
                  key={goal.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, goal.id!)}
                  onDragOver={(e) => handleDragOver(e, goal.id!)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, goal.id!)}
                  onDragEnd={handleDragEnd}
                  className={`p-4 flex items-start gap-3 transition-colors ${
                    draggedGoalId === goal.id ? "opacity-50 bg-lsc-cream/50 dark:bg-earth-700/50" : ""
                  } ${
                    dragOverGoalId === goal.id ? "bg-lsc-orange/10 border-l-4 border-lsc-orange" : ""
                  }`}
                >
                  {/* Drag Handle */}
                  <div className="flex-shrink-0 pt-1 cursor-grab active:cursor-grabbing">
                    <GripVertical className="h-5 w-5 text-lsc-dark/30 dark:text-lsc-cream/30 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{goal.title}</h3>
                      {goal.is_public ? (
                        <span title="Public"><Eye className="h-4 w-4 text-green-600" aria-hidden="true" /></span>
                      ) : (
                        <span title="Private"><EyeOff className="h-4 w-4 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" /></span>
                      )}
                      {goal.staff_can_update && (
                        <span title="Staff can update"><Users className="h-4 w-4 text-blue-600" aria-hidden="true" /></span>
                      )}
                      <CommentCountBadge count={goal.comment_count || 0} />
                    </div>
                    {goal.description && (
                      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 line-clamp-2">
                        <RichTextDisplay content={goal.description} />
                      </div>
                    )}
                    <div className="flex gap-2 mt-2 text-xs flex-wrap">
                      {goal.category && (
                        <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">
                          {goal.category}
                        </span>
                      )}
                      {goal.department && (
                        <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                          {goal.department}
                        </span>
                      )}
                      <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light rounded">
                        {goal.progress}%
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => setViewingGoalId(viewingGoalId === goal.id ? null : goal.id!)}
                      className={`p-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded ${viewingGoalId === goal.id ? "text-lsc-orange bg-lsc-cream dark:bg-lsc-brown" : "text-lsc-dark/70 dark:text-lsc-cream/70"}`}
                      aria-label={`${viewingGoalId === goal.id ? "Hide" : "View"} comments for ${goal.title}`}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => openGoalModal(goal)}
                      className="p-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded"
                      aria-label={`Edit goal ${goal.title}`}
                    >
                      <Edit2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => setDeleteGoalConfirm({ id: goal.id!, title: goal.title })}
                      className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                      aria-label={`Delete goal ${goal.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Milestones Tab */}
      {activeTab === "milestones" && plan?.id && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Milestones & Achievements</h2>
            <button
              onClick={() => openMilestoneModal()}
              className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange text-white rounded-2xl text-sm hover:bg-lsc-orange"
            >
              <Plus className="h-4 w-4" /> Add Milestone
            </button>
          </div>
          <div className="divide-y divide-lsc-border dark:divide-earth-700">
            {milestones.length === 0 ? (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/80">
                No milestones yet. Celebrate your achievements!
              </div>
            ) : (
              milestones.map((milestone) => (
                <div key={milestone.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Award className={`h-5 w-5 ${milestone.is_featured ? "text-lsc-orange" : "text-lsc-dark/70 dark:text-lsc-cream/70"}`} />
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{milestone.title}</h3>
                      {milestone.is_featured && <Star className="h-4 w-4 text-lsc-orange" aria-hidden="true" />}
                      {milestone.is_public ? (
                        <span title="Public"><Eye className="h-4 w-4 text-green-600" aria-hidden="true" /></span>
                      ) : (
                        <span title="Private"><EyeOff className="h-4 w-4 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" /></span>
                      )}
                    </div>
                    {milestone.celebration_text && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{milestone.celebration_text}</p>
                    )}
                    <div className="flex gap-2 mt-2 text-xs">
                      <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">
                        {milestone.milestone_type}
                      </span>
                      {milestone.achieved_date && (
                        <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">
                          {new Date(milestone.achieved_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openMilestoneModal(milestone)}
                      className="p-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded"
                      aria-label={`Edit milestone ${milestone.title}`}
                    >
                      <Edit2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => setDeleteMilestoneConfirm({ id: milestone.id!, title: milestone.title })}
                      className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                      aria-label={`Delete milestone ${milestone.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === "templates" && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Goal Templates</h2>
            <div className="flex gap-2">
              {templates.length === 0 && (
                <button
                  onClick={seedTemplates}
                  className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded-2xl text-sm hover:bg-green-700"
                >
                  <Download className="h-4 w-4" /> Load Default Templates
                </button>
              )}
              <button
                onClick={() => openTemplateModal()}
                className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange text-white rounded-2xl text-sm hover:bg-lsc-orange"
              >
                <Plus className="h-4 w-4" /> Add Template
              </button>
            </div>
          </div>
          <div className="divide-y divide-lsc-border dark:divide-earth-700">
            {templates.length === 0 ? (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/80">
                <Layers className="h-12 w-12 mx-auto mb-4 text-lsc-border" />
                <p>No templates yet. Create custom templates or load default templates to get started.</p>
              </div>
            ) : (
              templates.map((template) => (
                <div key={template.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Layers className="h-5 w-5 text-lsc-orange" />
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{template.name}</h3>
                      {template.is_system_template && (
                        <span className="px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                          System
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 line-clamp-2 mb-2">
                      {template.description}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {template.category && (
                        <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">
                          {template.category}
                        </span>
                      )}
                      {template.suggested_timeline_months && (
                        <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">
                          {template.suggested_timeline_months} months
                        </span>
                      )}
                      {template.default_metrics.length > 0 && (
                        <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">
                          {template.default_metrics.length} metrics
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openTemplateModal(template)}
                      className="p-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded"
                      aria-label={`Edit template ${template.name}`}
                    >
                      <Edit2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => setDeleteTemplateConfirm({ id: template.id!, name: template.name })}
                      className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                      aria-label={`Delete template ${template.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* History Timeline Tab */}
      {activeTab === "history" && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow">
          <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Library History Timeline</h2>
            <button
              onClick={addTimelineEvent}
              className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange text-white rounded-2xl text-sm hover:bg-lsc-orange"
            >
              <Plus className="h-4 w-4" /> Add Event
            </button>
          </div>

          {editingEvent && (
            <div className="p-4 bg-lsc-cream dark:bg-lsc-dark/20 border-b border-lsc-border dark:border-earth-700">
              <div className="grid md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Year</label>
                  <input
                    type="number"
                    value={editingEvent.year}
                    onChange={(e) => setEditingEvent({ ...editingEvent, year: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Title</label>
                  <input
                    type="text"
                    value={editingEvent.title}
                    onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    placeholder="e.g., Library Founded"
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Description</label>
                  <textarea
                    value={editingEvent.description || ""}
                    onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Image URL</label>
                  <input
                    type="text"
                    value={editingEvent.image_url || ""}
                    onChange={(e) => setEditingEvent({ ...editingEvent, image_url: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    placeholder="/images/history/..."
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={saveTimelineEvent}
                  className="px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange"
                >
                  Save Event
                </button>
                <button
                  onClick={() => { setEditingEvent(null); setEditingEventIndex(null); }}
                  className="px-4 py-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="divide-y divide-lsc-border dark:divide-earth-700">
            {planForm.history_timeline.length === 0 ? (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/80">
                No timeline events yet. Add your library's history.
              </div>
            ) : (
              planForm.history_timeline.map((event, i) => (
                <div key={i} className="p-4 flex items-start gap-4">
                  <div className="text-2xl font-bold text-lsc-orange w-16">{event.year}</div>
                  <div className="flex-1">
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{event.title}</h3>
                    {event.description && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">{event.description}</p>
                    )}
                    {event.image_url && (
                      <span className="text-xs text-blue-600 dark:text-blue-400 mt-1 flex items-center gap-1">
                        <Image className="h-3 w-3" /> {event.image_url}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => editTimelineEvent(i)}
                      className="p-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteTimelineEvent(i)}
                      className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {planForm.history_timeline.length > 0 && (
            <div className="p-4 border-t border-lsc-border dark:border-earth-700">
              <button
                onClick={savePlan}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange"
              >
                <Save className="h-4 w-4" /> Save Timeline Changes
              </button>
            </div>
          )}
        </div>
      )}

      {/* Import/Export Tab */}
      {activeTab === "import" && (
        <div className="space-y-6">
          {/* Export */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow p-6">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Plan
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              Download the current strategic plan as a JSON file for backup or transfer.
            </p>
            <button
              onClick={exportPlan}
              disabled={!plan?.id}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-2xl hover:bg-green-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Export Current Plan
            </button>
          </div>

          {/* Import */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow p-6">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Import Plan
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              Import a strategic plan from a JSON file. This will create a new plan.
            </p>
            <textarea
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              rows={10}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream font-mono text-sm mb-4"
              placeholder='Paste your JSON here...\n{\n  "title": "2025-2028 Strategic Plan",\n  "period_start": "2025-01-01",\n  "period_end": "2028-12-31",\n  ...\n}'
            />
            <button
              onClick={importPlan}
              disabled={!importJson.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" /> Import Plan
            </button>
          </div>
        </div>
      )}

      {/* Goal Edit Modal */}
      {showGoalModal && editingGoal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                {editingGoal.id ? "Edit Goal" : "Add Goal"}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Title *</label>
                  <input
                    type="text"
                    value={editingGoal.title}
                    onChange={(e) => setEditingGoal({ ...editingGoal, title: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <RichTextEditor
                    label="Description (Internal)"
                    value={editingGoal.description || ""}
                    onChange={(value) => setEditingGoal({ ...editingGoal, description: value })}
                    rows={3}
                    placeholder="Detailed internal description with formatting..."
                  />
                </div>
                <div>
                  <RichTextEditor
                    label="Public Description"
                    value={editingGoal.public_description || ""}
                    onChange={(value) => setEditingGoal({ ...editingGoal, public_description: value })}
                    rows={3}
                    placeholder="Simplified version for public display..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Category</label>
                    <input
                      type="text"
                      value={editingGoal.category || ""}
                      onChange={(e) => setEditingGoal({ ...editingGoal, category: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                      placeholder="Community, Technology, etc."
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Department</label>
                    <input
                      type="text"
                      value={editingGoal.department || ""}
                      onChange={(e) => setEditingGoal({ ...editingGoal, department: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                      placeholder="Youth Services, Technical, etc."
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Target Date</label>
                    <input
                      type="date"
                      value={editingGoal.target_date?.split("T")[0] || ""}
                      onChange={(e) => setEditingGoal({ ...editingGoal, target_date: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Priority</label>
                    <select
                      value={editingGoal.priority}
                      onChange={(e) => setEditingGoal({ ...editingGoal, priority: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value={1}>1 - Highest</option>
                      <option value={2}>2 - High</option>
                      <option value={3}>3 - Medium</option>
                      <option value={4}>4 - Low</option>
                      <option value={5}>5 - Lowest</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingGoal.is_public}
                      onChange={(e) => setEditingGoal({ ...editingGoal, is_public: e.target.checked })}
                      className="w-4 h-4 rounded border-lsc-border"
                    />
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Show on public page</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingGoal.staff_can_update}
                      onChange={(e) => setEditingGoal({ ...editingGoal, staff_can_update: e.target.checked })}
                      className="w-4 h-4 rounded border-lsc-border"
                    />
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Staff can update progress</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => setShowGoalModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl"
                >
                  Cancel
                </button>
                <button
                  onClick={saveGoal}
                  disabled={!editingGoal.title}
                  className="px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange disabled:opacity-50"
                >
                  Save Goal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Milestone Edit Modal */}
      {showMilestoneModal && editingMilestone && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                {editingMilestone.id ? "Edit Milestone" : "Add Milestone"}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Title *</label>
                  <input
                    type="text"
                    value={editingMilestone.title}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, title: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    placeholder="e.g., 1000 New Library Cards!"
                  />
                </div>
                <div>
                  <RichTextEditor
                    label="Celebration Text"
                    value={editingMilestone.celebration_text || ""}
                    onChange={(value) => setEditingMilestone({ ...editingMilestone, celebration_text: value })}
                    rows={3}
                    placeholder="Public celebration message..."
                  />
                </div>
                <div>
                  <RichTextEditor
                    label="Impact Story"
                    value={editingMilestone.impact_story || ""}
                    onChange={(value) => setEditingMilestone({ ...editingMilestone, impact_story: value })}
                    rows={4}
                    placeholder="Community impact narrative..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Type</label>
                    <select
                      value={editingMilestone.milestone_type}
                      onChange={(e) => setEditingMilestone({ ...editingMilestone, milestone_type: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    >
                      {milestoneTypes.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Achieved Date</label>
                    <input
                      type="date"
                      value={editingMilestone.achieved_date?.split("T")[0] || ""}
                      onChange={(e) => setEditingMilestone({ ...editingMilestone, achieved_date: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Photo URL</label>
                  <input
                    type="text"
                    value={editingMilestone.photo_url || ""}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, photo_url: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    placeholder="/images/milestones/..."
                  />
                </div>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingMilestone.is_public}
                      onChange={(e) => setEditingMilestone({ ...editingMilestone, is_public: e.target.checked })}
                      className="w-4 h-4 rounded border-lsc-border"
                    />
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Show on public page</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingMilestone.is_featured}
                      onChange={(e) => setEditingMilestone({ ...editingMilestone, is_featured: e.target.checked })}
                      className="w-4 h-4 rounded border-lsc-border"
                    />
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Featured (highlight on home)</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => setShowMilestoneModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl"
                >
                  Cancel
                </button>
                <button
                  onClick={saveMilestone}
                  disabled={!editingMilestone.title}
                  className="px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange disabled:opacity-50"
                >
                  Save Milestone
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteGoalConfirm}
        title="Delete Goal?"
        message={`Are you sure you want to delete "${deleteGoalConfirm?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => { if (deleteGoalConfirm) deleteGoal(deleteGoalConfirm.id) }}
        onCancel={() => setDeleteGoalConfirm(null)}
      />

      <ConfirmDialog
        isOpen={!!deleteMilestoneConfirm}
        title="Delete Milestone?"
        message={`Are you sure you want to delete "${deleteMilestoneConfirm?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => { if (deleteMilestoneConfirm) deleteMilestone(deleteMilestoneConfirm.id) }}
        onCancel={() => setDeleteMilestoneConfirm(null)}
      />
    </div>
  );
}
