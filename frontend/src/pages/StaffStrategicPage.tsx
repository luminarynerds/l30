import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { StaffSidebar } from "./StaffDashboardPage";
import { API_BASE } from '@/api/types';
import {
  Target, TrendingUp, Users, Building2, CheckCircle2,
  Clock, Award, ChevronRight, BarChart3, Lightbulb
} from "lucide-react";
import api from "../api/api";
import toast from "react-hot-toast";

interface Goal {
  id: number;
  title: string;
  description?: string;
  category?: string;
  department?: string;
  progress: number;
  status: string;
  can_update: boolean;
  target_date?: string;
  metrics?: { name: string; current: number; target: number; unit?: string }[];
}

interface StaffGoalsData {
  has_plan: boolean;
  plan_title?: string;
  mission?: string;
  goals: Goal[];
}

const statusColors: Record<string, string> = {
  not_started: "bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300",
  on_track: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  at_risk: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  delayed: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  completed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
};

const statusLabels: Record<string, string> = {
  not_started: "Not Started",
  on_track: "On Track",
  at_risk: "At Risk",
  delayed: "Delayed",
  completed: "Completed",
};

const departmentColors: Record<string, string> = {
  "Youth Services": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
  "Adult Services": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  "Technical Services": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  "Circulation": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  "Administration": "bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light",
  "Outreach": "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  default: "bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-lsc-cream/80",
};

export default function StaffStrategicPage() {
  const { user } = useAuth();
  const isStaff = user && ["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  const [data, setData] = useState<StaffGoalsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateForm, setUpdateForm] = useState({ progress: 0, note: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isStaff) {
      fetchGoals();
    }
  }, [isStaff]);

  const fetchGoals = async () => {
    setLoading(true);
    try {
      const res = await api.get(`${API_BASE}/strategic/staff/my-goals`);
      setData(res);
    } catch (_err) {
      toast.error("Failed to load strategic goals");
    } finally {
      setLoading(false);
    }
  };

  const openUpdateModal = (goal: Goal) => {
    setSelectedGoal(goal);
    setUpdateForm({ progress: goal.progress, note: "" });
    setShowUpdateModal(true);
  };

  const submitUpdate = async () => {
    if (!selectedGoal) return;
    setSubmitting(true);
    try {
      await api.post(`${API_BASE}/strategic/goals/${selectedGoal.id}/progress`, {
        progress: updateForm.progress,
        note: updateForm.note,
      });
      toast.success("Progress updated! Thank you for your contribution.");
      setShowUpdateModal(false);
      fetchGoals();
    } catch (_err) {
      toast.error("Failed to submit update");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isStaff) {
    return (
      <div className="min-h-screen">
        <div className="flex flex-col lg:flex-row gap-6">
          <StaffSidebar activeTab="strategic" />
          <section className="flex-1 min-w-0">
            <div className="py-8 px-4 text-center">
              <Users className="h-16 w-16 text-lsc-border mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Staff Access Required</h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
                This page is available to library staff members.
              </p>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="flex flex-col lg:flex-row gap-6">
          <StaffSidebar activeTab="strategic" />
          <section className="flex-1 min-w-0">
            <div className="py-8 px-4">
              <div className="motion-safe:animate-pulse space-y-4">
                <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-1/3"></div>
                <div className="h-64 bg-lsc-cream dark:bg-lsc-brown rounded"></div>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (!data?.has_plan) {
    return (
      <div className="min-h-screen">
        <div className="flex flex-col lg:flex-row gap-6">
          <StaffSidebar activeTab="strategic" />
          <section className="flex-1 min-w-0">
            <div className="py-8 px-4 text-center">
              <Target className="h-16 w-16 text-lsc-border mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Strategic Goals</h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
                No active strategic plan is currently in place.
              </p>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Group goals by department
  const myGoals = data.goals.filter(g => g.can_update);
  const otherGoals = data.goals.filter(g => !g.can_update);
  const departments = [...new Set(data.goals.map(g => g.department).filter(Boolean))];

  // Calculate stats
  const totalProgress = data.goals.length > 0
    ? Math.round(data.goals.reduce((sum, g) => sum + g.progress, 0) / data.goals.length)
    : 0;
  const completedGoals = data.goals.filter(g => g.status === "completed").length;

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="strategic" />
        <section className="flex-1 min-w-0 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
          <Target className="h-7 w-7 text-lsc-orange" />
          My Goals
        </h1>
        {data.plan_title && (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            {data.plan_title}
          </p>
        )}
      </div>

      {/* Mission Reminder */}
      {data.mission && (
        <div className="bg-gradient-to-r from-amber-50 to-cream-100 dark:from-lsc-dark/20 dark:to-earth-800 rounded-xl p-6 mb-8 border border-earth-100 dark:border-earth-900/30">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center shrink-0">
              <Lightbulb className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Our Mission</h2>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{data.mission}</p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-dark/30 rounded-xl flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{totalProgress}%</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Overall Progress</p>
            </div>
          </div>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{completedGoals}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Completed</p>
            </div>
          </div>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{data.goals.length}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Goals</p>
            </div>
          </div>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{myGoals.length}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">You Can Update</p>
            </div>
          </div>
        </div>
      </div>

      {/* Goals I Can Update */}
      {myGoals.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            Goals You Can Contribute To
          </h2>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm divide-y divide-lsc-border dark:divide-earth-700">
            {myGoals.map((goal) => (
              <div key={goal.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {goal.title}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[goal.status]}`}>
                        {statusLabels[goal.status]}
                      </span>
                      {goal.department && (
                        <span className={`px-2 py-0.5 rounded text-xs ${departmentColors[goal.department] || departmentColors.default}`}>
                          {goal.department}
                        </span>
                      )}
                    </div>

                    {goal.description && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                        {goal.description}
                      </p>
                    )}

                    {/* Progress */}
                    <div className="mb-3">
                      <div className="flex justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                        <span>Progress</span>
                        <span>{goal.progress}%</span>
                      </div>
                      <div className="h-2.5 bg-lsc-cream dark:bg-lsc-brown rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            goal.progress >= 100
                              ? "bg-blue-500"
                              : goal.progress >= 75
                              ? "bg-green-500"
                              : goal.progress >= 50
                              ? "bg-lsc-orange"
                              : "bg-earth-400"
                          }`}
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Metrics */}
                    {goal.metrics && goal.metrics.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {goal.metrics.slice(0, 2).map((metric, i) => (
                          <div
                            key={i}
                            className="px-3 py-1.5 bg-lsc-cream dark:bg-lsc-brown rounded-xl text-sm"
                          >
                            <span className="text-lsc-dark/70 dark:text-lsc-cream/80">{metric.name}:</span>{" "}
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {metric.current}/{metric.target} {metric.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {goal.target_date && (
                      <div className="flex items-center gap-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                        <Clock className="h-4 w-4" />
                        Target: {new Date(goal.target_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => openUpdateModal(goal)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors shrink-0"
                  >
                    <TrendingUp className="h-4 w-4" />
                    Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other Strategic Goals */}
      {otherGoals.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            Other Library Goals
          </h2>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm divide-y divide-lsc-border dark:divide-earth-700">
            {otherGoals.map((goal) => (
              <div key={goal.id} className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {goal.title}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[goal.status]}`}>
                        {statusLabels[goal.status]}
                      </span>
                      {goal.category && (
                        <span className="px-2 py-0.5 rounded text-xs bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80">
                          {goal.category}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 h-2 bg-lsc-cream dark:bg-lsc-brown rounded-full overflow-hidden">
                        <div
                          className="h-full bg-lsc-orange"
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 w-12">
                        {goal.progress}%
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Departments Overview */}
      {departments.length > 0 && (
        <div className="mt-8 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Departments Contributing
          </h3>
          <div className="flex flex-wrap gap-2">
            {departments.map((dept) => {
              const count = data.goals.filter(g => g.department === dept).length;
              return (
                <span
                  key={dept}
                  className={`px-4 py-2 rounded-xl text-sm font-medium ${
                    departmentColors[dept || ""] || departmentColors.default
                  }`}
                >
                  {dept} ({count} {count === 1 ? "goal" : "goals"})
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Progress Update Modal */}
      {showUpdateModal && selectedGoal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    Update Progress
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    {selectedGoal.title}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Progress: {updateForm.progress}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={updateForm.progress}
                    onChange={(e) => setUpdateForm({ ...updateForm, progress: parseInt(e.target.value) })}
                    className="w-full h-2 bg-lsc-cream dark:bg-lsc-brown rounded-xl appearance-none cursor-pointer accent-green-600"
                  />
                  <div className="flex justify-between text-xs text-lsc-dark/70 mt-1">
                    <span>0%</span>
                    <span>50%</span>
                    <span>100%</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    What did you accomplish? (optional)
                  </label>
                  <textarea
                    value={updateForm.note}
                    onChange={(e) => setUpdateForm({ ...updateForm, note: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                    placeholder="Share what progress was made..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowUpdateModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={submitUpdate}
                  disabled={submitting}
                  className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full motion-safe:animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Award className="h-4 w-4" />
                      Submit Update
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </section>
      </div>
    </div>
  );
}