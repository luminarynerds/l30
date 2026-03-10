import React, { useState, useEffect } from 'react';

// Types
interface FairSchedulingDashboard {
  current_generation: ScheduleGeneration | null;
  overall_fairness_score: number;
  staff_fairness: StaffFairness[];
  fatigue_summary: FatigueSummary;
  open_callouts: CalloutRequest[];
  preference_insights: PreferenceInsights;
  payroll_status: PayrollStatus;
  upcoming_highlights: Record<string, unknown>[];
}

interface ScheduleGeneration {
  id: number;
  branch_id: number;
  period_start: string;
  period_end: string;
  status: string;
  objective_value: number | null;
  solve_time_seconds: number | null;
  total_shifts_assigned: number;
  total_violations: number;
  fairness_score: number | null;
  constraint_summary: Record<string, unknown> | null;
  is_published: boolean;
  created_at: string;
}

interface StaffFairness {
  staff_id: number;
  name: string;
  overall_score: number;
  hours_score: number;
  weekend_score: number;
  shift_type_score: number;
  total_hours: number;
}

interface FatigueSummary {
  total_staff: number;
  levels: { critical: number; high: number; moderate: number; low: number };
  average_score: number;
  alerts: FatigueAlert[];
}

interface FatigueAlert {
  staff_id: number;
  fatigue_level: string;
  fatigue_score: number;
  alert: string;
}

interface CalloutRequest {
  id: number;
  shift_date: string;
  shift_start: string;
  shift_end: string;
  status: string;
  urgency: string;
  staff_contacted_count: number;
}

interface PreferenceInsights {
  total_learned: number;
  confirmed: number;
  high_confidence: number;
}

interface PayrollStatus {
  latest_batch: string | null;
  latest_status: string;
  latest_period: string | null;
}

interface LearnedPreference {
  id: number;
  preference_category: string;
  preference_value: string;
  preference_strength: number;
  confidence: number;
  evidence: { type: string; count: number; detail: string }[];
  is_confirmed: boolean | null;
}

// Score color helper
function getScoreColor(score: number): string {
  if (score >= 90) return 'text-green-600';
  if (score >= 80) return 'text-green-500';
  if (score >= 70) return 'text-yellow-500';
  if (score >= 60) return 'text-orange-500';
  return 'text-red-500';
}

function getScoreBg(score: number): string {
  if (score >= 90) return 'bg-green-100 dark:bg-green-900/30';
  if (score >= 80) return 'bg-green-50 dark:bg-green-900/20';
  if (score >= 70) return 'bg-yellow-50 dark:bg-yellow-900/20';
  if (score >= 60) return 'bg-orange-50 dark:bg-orange-900/20';
  return 'bg-red-50 dark:bg-red-900/20';
}

function getFatigueBg(level: string): string {
  switch (level) {
    case 'critical': return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
    case 'high': return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300';
    case 'moderate': return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
    default: return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
  }
}

function getUrgencyBg(urgency: string): string {
  switch (urgency) {
    case 'emergency': return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700';
    case 'high': return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 border-orange-300 dark:border-orange-700';
    case 'medium': return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700';
    default: return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light border-earth-300 dark:border-earth-600';
  }
}

function getStatusBadge(status: string): string {
  switch (status) {
    case 'optimal': return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
    case 'feasible': return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
    case 'infeasible': return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
    default: return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
  }
}

// Fairness Score Bar
function FairnessBar({ label, score }: { label: string; score: number }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="text-sm text-earth-600 dark:text-earth-300 w-24">{label}</span>
      <div className="flex-1 bg-earth-200 dark:bg-earth-600 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full ${
            score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-yellow-500' : 'bg-red-500'
          }`}
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>
      <span className={`text-sm font-medium w-10 text-right ${getScoreColor(score)}`}>
        {score.toFixed(0)}
      </span>
    </div>
  );
}

export default function FairSchedulingDashboardPage() {
  const [dashboard, setDashboard] = useState<FairSchedulingDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'fairness' | 'fatigue' | 'callouts' | 'preferences' | 'payroll'>('overview');
  const [branchId] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [preferences, setPreferences] = useState<LearnedPreference[]>([]);

  useEffect(() => {
    fetchDashboard();
  }, [branchId]);

  async function fetchDashboard() {
    try {
      setLoading(true);
      const response = await fetch(`/api/v1/fair-scheduling/dashboard?branch_id=${branchId}`);
      if (!response.ok) throw new Error('Failed to load dashboard');
      const data = await response.json();
      setDashboard(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateSchedule() {
    try {
      setGenerating(true);
      const today = new Date();
      const nextMonday = new Date(today);
      nextMonday.setDate(today.getDate() + (8 - today.getDay()) % 7);
      const endDate = new Date(nextMonday);
      endDate.setDate(nextMonday.getDate() + 13);

      await fetch('/api/v1/fair-scheduling/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch_id: branchId,
          period_start: nextMonday.toISOString().split('T')[0],
          period_end: endDate.toISOString().split('T')[0],
        }),
      });
      await fetchDashboard();
    } catch (err: unknown) {
      setError('Schedule generation failed');
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-300">{error}</p>
          <button onClick={fetchDashboard} className="mt-2 text-red-600 underline">Retry</button>
        </div>
      </div>
    );
  }

  const data = dashboard!;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50">Fair Scheduling Dashboard</h1>
          <p className="text-sm text-earth-600 dark:text-earth-300">
            Transparent, equitable staff scheduling with constraint optimization
          </p>
        </div>
        <button
          onClick={handleGenerateSchedule}
          disabled={generating}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {generating ? 'Generating...' : 'Generate Schedule'}
        </button>
      </div>

      {/* Top-Level Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className={`rounded-lg p-4 border ${getScoreBg(data.overall_fairness_score)}`}>
          <p className="text-sm text-earth-600 dark:text-earth-300">Overall Fairness</p>
          <p className={`text-3xl font-bold ${getScoreColor(data.overall_fairness_score)}`}>
            {data.overall_fairness_score.toFixed(0)}
          </p>
          <p className="text-xs text-earth-600 dark:text-earth-300">Target: 85+</p>
        </div>
        <div className="rounded-lg p-4 border bg-white dark:bg-earth-800">
          <p className="text-sm text-earth-600 dark:text-earth-300">Active Generation</p>
          <p className="text-lg font-semibold">
            {data.current_generation ? (
              <span className={`inline-flex px-2 py-0.5 text-xs rounded-full ${getStatusBadge(data.current_generation.status)}`}>
                {data.current_generation.status}
              </span>
            ) : 'None'}
          </p>
          {data.current_generation && (
            <p className="text-xs text-earth-600 dark:text-earth-300">
              {data.current_generation.total_shifts_assigned} shifts assigned
            </p>
          )}
        </div>
        <div className="rounded-lg p-4 border bg-white dark:bg-earth-800">
          <p className="text-sm text-earth-600 dark:text-earth-300">Team Fatigue</p>
          <p className="text-lg font-semibold">
            Avg: {data.fatigue_summary.average_score.toFixed(0)}/100
          </p>
          <div className="flex gap-1 mt-1">
            {data.fatigue_summary.levels.critical > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                {data.fatigue_summary.levels.critical} critical
              </span>
            )}
            {data.fatigue_summary.levels.high > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300">
                {data.fatigue_summary.levels.high} high
              </span>
            )}
          </div>
        </div>
        <div className="rounded-lg p-4 border bg-white dark:bg-earth-800">
          <p className="text-sm text-earth-600 dark:text-earth-300">Open Call-Outs</p>
          <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">{data.open_callouts.length}</p>
          <p className="text-xs text-earth-600 dark:text-earth-300">Needing coverage</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6">
        <nav className="flex gap-6">
          {(['overview', 'fairness', 'fatigue', 'callouts', 'preferences', 'payroll'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 px-1 text-sm font-medium border-b-2 ${
                activeTab === tab
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Schedule Generation Status */}
          {data.current_generation && (
            <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
              <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3">Latest Schedule Generation</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Period</span>
                  <span>{data.current_generation.period_start} to {data.current_generation.period_end}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusBadge(data.current_generation.status)}`}>
                    {data.current_generation.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Shifts Assigned</span>
                  <span className="font-medium">{data.current_generation.total_shifts_assigned}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Violations</span>
                  <span className={data.current_generation.total_violations > 0 ? 'text-red-600' : 'text-green-600'}>
                    {data.current_generation.total_violations}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Fairness Score</span>
                  <span className={`font-medium ${getScoreColor(data.current_generation.fairness_score || 0)}`}>
                    {data.current_generation.fairness_score?.toFixed(1) || 'N/A'}
                  </span>
                </div>
                {data.current_generation.solve_time_seconds && (
                  <div className="flex justify-between">
                    <span className="text-earth-600 dark:text-earth-300">Solve Time</span>
                    <span>{data.current_generation.solve_time_seconds.toFixed(1)}s</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Published</span>
                  <span>{data.current_generation.is_published ? 'Yes' : 'No'}</span>
                </div>
              </div>
              {!data.current_generation.is_published &&
                (data.current_generation.status === 'optimal' || data.current_generation.status === 'feasible') && (
                <button className="mt-3 w-full px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                  Publish Schedule
                </button>
              )}
            </div>
          )}

          {/* Preference Insights */}
          <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
            <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3">Preference Learning</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-earth-600 dark:text-earth-300">Preferences Learned</span>
                <span className="font-medium">{data.preference_insights.total_learned}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-earth-600 dark:text-earth-300">Staff Confirmed</span>
                <span className="font-medium">{data.preference_insights.confirmed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-earth-600 dark:text-earth-300">High Confidence</span>
                <span className="font-medium">{data.preference_insights.high_confidence}</span>
              </div>
            </div>
            <p className="mt-3 text-xs text-earth-600 dark:text-earth-300">
              Preferences are learned from shift swap patterns, call-out history,
              and stated preferences. Staff can confirm or override learned preferences.
            </p>
          </div>

          {/* Payroll Status */}
          <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
            <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3">Payroll Integration</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-earth-600 dark:text-earth-300">Latest Batch</span>
                <span className="font-mono text-xs">{data.payroll_status.latest_batch || 'None'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-earth-600 dark:text-earth-300">Status</span>
                <span className="capitalize">{data.payroll_status.latest_status}</span>
              </div>
              {data.payroll_status.latest_period && (
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Period</span>
                  <span>{data.payroll_status.latest_period}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'fairness' && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Staff Fairness Scores</h3>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Each staff member's schedule is scored for equity across hours, weekends,
            shift types, and preferences. Click a name to see why they got their schedule.
          </p>
          <div className="space-y-4">
            {data.staff_fairness.map(staff => (
              <div key={staff.staff_id} className={`p-4 rounded-lg border ${getScoreBg(staff.overall_score)}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-medium text-earth-900 dark:text-earth-50">{staff.name}</span>
                    <span className="text-sm text-earth-600 dark:text-earth-300 ml-2">
                      {staff.total_hours.toFixed(1)}h scheduled
                    </span>
                  </div>
                  <span className={`text-2xl font-bold ${getScoreColor(staff.overall_score)}`}>
                    {staff.overall_score.toFixed(0)}
                  </span>
                </div>
                <FairnessBar label="Hours" score={staff.hours_score} />
                <FairnessBar label="Weekends" score={staff.weekend_score} />
                <FairnessBar label="Shift Types" score={staff.shift_type_score} />
              </div>
            ))}
            {data.staff_fairness.length === 0 && (
              <p className="text-earth-600 dark:text-earth-300 text-center py-8">
                No fairness data available. Generate a schedule to see fairness scores.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'fatigue' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
            <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Team Fatigue Monitor</h3>
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                <p className="text-2xl font-bold text-green-600">{data.fatigue_summary.levels.low}</p>
                <p className="text-xs text-green-700 dark:text-green-300">Low</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                <p className="text-2xl font-bold text-yellow-600">{data.fatigue_summary.levels.moderate}</p>
                <p className="text-xs text-yellow-700 dark:text-yellow-300">Moderate</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                <p className="text-2xl font-bold text-orange-600">{data.fatigue_summary.levels.high}</p>
                <p className="text-xs text-orange-700 dark:text-orange-300">High</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                <p className="text-2xl font-bold text-red-600">{data.fatigue_summary.levels.critical}</p>
                <p className="text-xs text-red-700 dark:text-red-300">Critical</p>
              </div>
            </div>
          </div>

          {data.fatigue_summary.alerts.length > 0 && (
            <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
              <h3 className="font-semibold text-red-900 dark:text-red-200 mb-3">Fatigue Alerts</h3>
              <div className="space-y-3">
                {data.fatigue_summary.alerts.map((alert, i) => (
                  <div key={i} className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 text-xs rounded-full ${getFatigueBg(alert.fatigue_level)}`}>
                        {alert.fatigue_level}
                      </span>
                      <span className="text-sm font-medium">Score: {alert.fatigue_score}</span>
                    </div>
                    <p className="text-sm text-red-800 dark:text-red-300">{alert.alert}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'callouts' && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Call-Out Coverage</h3>
          {data.open_callouts.length > 0 ? (
            <div className="space-y-3">
              {data.open_callouts.map(callout => (
                <div key={callout.id} className={`p-4 rounded-lg border ${getUrgencyBg(callout.urgency)}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{callout.shift_date}</span>
                      <span className="text-sm">
                        {callout.shift_start} - {callout.shift_end}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase font-semibold">{callout.urgency}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-white dark:bg-earth-800">{callout.status}</span>
                    </div>
                  </div>
                  <p className="text-sm">{callout.staff_contacted_count} staff contacted</p>
                  <button className="mt-2 px-3 py-1 bg-white dark:bg-earth-800 rounded text-sm font-medium hover:bg-earth-50 dark:hover:bg-earth-800 border">
                    View Candidates
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-earth-600 dark:text-earth-300 text-center py-8">
              No open call-outs. All shifts are covered.
            </p>
          )}
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Preference Learning</h3>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            The system learns staff preferences from their behavior: shift swaps,
            call-out patterns, and explicit preferences. Staff can confirm or reject
            learned preferences to improve accuracy.
          </p>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center p-4 rounded-lg bg-indigo-50 dark:bg-indigo-900/20">
              <p className="text-2xl font-bold text-indigo-600">{data.preference_insights.total_learned}</p>
              <p className="text-xs text-indigo-700 dark:text-indigo-300">Preferences Learned</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-900/20">
              <p className="text-2xl font-bold text-green-600">{data.preference_insights.confirmed}</p>
              <p className="text-xs text-green-700 dark:text-green-300">Staff Confirmed</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-earth-50 dark:bg-earth-800/20">
              <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{data.preference_insights.high_confidence}</p>
              <p className="text-xs text-lsc-orange dark:text-lsc-orange-light">High Confidence</p>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-700">
            <h4 className="text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">How It Works</h4>
            <ul className="text-sm text-earth-600 dark:text-earth-300 space-y-1">
              <li>Shift swaps reveal hidden preferences (trading away = dislike, seeking = like)</li>
              <li>Call-out patterns on specific days/shifts indicate avoidance</li>
              <li>Explicit stated preferences carry the strongest weight</li>
              <li>Confidence grows with more data points (minimum 10 for high confidence)</li>
              <li>Staff confirmation boosts confidence; rejection reduces it</li>
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'payroll' && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border p-5">
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Payroll Integration</h3>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-earth-700 dark:text-earth-200 mb-3">Latest Export</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Batch ID</span>
                  <span className="font-mono text-xs">{data.payroll_status.latest_batch || 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Status</span>
                  <span className="capitalize">{data.payroll_status.latest_status}</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-earth-700 dark:text-earth-200 mb-3">Hours Breakdown</h4>
              <p className="text-sm text-earth-600 dark:text-earth-300">
                Payroll automatically calculates regular, overtime, holiday,
                weekend differential, and evening differential hours from
                completed shift records.
              </p>
            </div>
          </div>
          <div className="mt-4 p-4 rounded-lg bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-700">
            <h4 className="text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Supported Export Formats</h4>
            <div className="flex gap-3">
              {['CSV', 'JSON', 'ADP', 'Paychex'].map(fmt => (
                <span key={fmt} className="px-3 py-1 bg-white dark:bg-earth-800 rounded-full border text-xs font-medium">
                  {fmt}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
