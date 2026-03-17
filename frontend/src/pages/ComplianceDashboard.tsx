/**
 * Compliance Dashboard
 * Main overview page with status cards, critical alerts, and upcoming deadlines
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useComplianceContext } from '../contexts/ComplianceContext';
import { useComplianceAlerts } from '../hooks/useComplianceApi';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Heart,
  Shield,
  Briefcase,
  Users,
  AlertCircle,
  RefreshCw,
  Loader2,
  ChevronRight,
  CalendarDays,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useTranslation } from '@/i18n'

type SortField = 'due_date' | 'severity' | 'type';
type SortDirection = 'asc' | 'desc';

export default function ComplianceDashboard(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth();
  const { dashboard, alerts, isLoading, error, refreshDashboard } =
    useComplianceContext();
  const alertsQuery = useComplianceAlerts();

  const [sortField, setSortField] = useState<SortField>('due_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshDashboard();
      toast.success('Compliance data updated');
    } catch (err: unknown) {
      toast.error(t('complianceDashboard.failedToRefreshData'));
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (severityFilter === 'all') return true;
    return alert.severity === severityFilter;
  });

  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    let compareValue = 0;
    if (sortField === 'due_date') {
      compareValue = new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    } else if (sortField === 'severity') {
      const severityRank = { critical: 0, high: 1, medium: 2, low: 3 };
      compareValue = severityRank[a.severity] - severityRank[b.severity];
    } else if (sortField === 'type') {
      compareValue = a.type.localeCompare(b.type);
    }
    return sortDirection === 'asc' ? compareValue : -compareValue;
  });

  const criticalAlerts = alerts.filter((a) => a.severity === 'critical').length;
  const overdueAlerts = alerts.filter((a) => a.status === 'overdue').length;

  if (isLoading && !dashboard) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 motion-safe:animate-spin text-brand-accent mx-auto mb-4" />
          <p className="text-brand-dark dark:text-brand-cream">Loading compliance dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-200">Error Loading Dashboard</h3>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Compliance Dashboard
              </h1>
              <p className="text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                Overview of organizational compliance status
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-50 text-white rounded-lg transition-colors"
            >
              {isRefreshing ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Cards */}
        {dashboard && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Compliance Score Card */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-brand-dark/60 dark:text-brand-cream/70">
                    Compliance Score
                  </p>
                  <p className="text-4xl font-bold text-brand-dark dark:text-brand-cream mt-2">
                    {dashboard.compliance_score}%
                  </p>
                </div>
                <div className="w-16 h-16 bg-brand-accent/10 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-brand-accent" />
                </div>
              </div>
            </div>

            {/* Policies in Compliance */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-brand-dark/60 dark:text-brand-cream/70">
                    Policies In Compliance
                  </p>
                  <p className="text-4xl font-bold text-brand-dark dark:text-brand-cream mt-2">
                    {dashboard.policies_in_compliance}/{dashboard.total_policies}
                  </p>
                </div>
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>

            {/* At Risk Policies */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-brand-dark/60 dark:text-brand-cream/70">
                    At Risk
                  </p>
                  <p className="text-4xl font-bold text-brand-dark dark:text-brand-cream mt-2">
                    {dashboard.policies_at_risk}
                  </p>
                </div>
                <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
            </div>

            {/* Critical Alerts */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-brand-dark/60 dark:text-brand-cream/70">
                    Critical Alerts
                  </p>
                  <p className="text-4xl font-bold text-brand-dark dark:text-brand-cream mt-2">
                    {criticalAlerts}
                  </p>
                </div>
                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <Link
            to="/staff/admin/compliance/insurance"
            className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 hover:shadow-md hover:border-brand-accent/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-accent/10 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-brand-accent" />
                </div>
                <span className="font-medium text-brand-dark dark:text-brand-cream">Insurance Policies</span>
              </div>
              <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent transition-colors" />
            </div>
          </Link>

          <Link
            to="/staff/admin/compliance/inspections"
            className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 hover:shadow-md hover:border-brand-accent/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-earth-100 dark:bg-earth-800/30 rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
                </div>
                <span className="font-medium text-brand-dark dark:text-brand-cream">Safety Inspections</span>
              </div>
              <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent transition-colors" />
            </div>
          </Link>

          <Link
            to="/staff/admin/compliance/certifications"
            className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 hover:shadow-md hover:border-brand-accent/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <span className="font-medium text-brand-dark dark:text-brand-cream">Staff Certifications</span>
              </div>
              <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent transition-colors" />
            </div>
          </Link>

          <Link
            to="/staff/admin/compliance/incidents"
            className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 hover:shadow-md hover:border-brand-accent/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <span className="font-medium text-brand-dark dark:text-brand-cream">Incidents</span>
              </div>
              <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent transition-colors" />
            </div>
          </Link>

          <Link
            to="/staff/admin/compliance/policies"
            className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 hover:shadow-md hover:border-brand-accent/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-100 dark:bg-teal-900/30 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                </div>
                <span className="font-medium text-brand-dark dark:text-brand-cream">Policy Reviews</span>
              </div>
              <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent transition-colors" />
            </div>
          </Link>

          <Link
            to="/staff/admin/compliance/audit"
            className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 hover:shadow-md hover:border-brand-accent/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <span className="font-medium text-brand-dark dark:text-brand-cream">Audit Readiness</span>
              </div>
              <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent transition-colors" />
            </div>
          </Link>
        </div>

        {/* Alerts Section */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700">
          <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-brand-accent" />
                Deadline Alerts {overdueAlerts > 0 && `(${overdueAlerts} Overdue)`}
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-3 py-1 text-sm border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
                >
                  <option value="all">All Severities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
          </div>

          {sortedAlerts.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-600 dark:text-green-400 mx-auto mb-3 opacity-50" />
              <p className="text-brand-dark dark:text-brand-cream font-medium">No alerts</p>
              <p className="text-brand-dark/60 dark:text-brand-cream/70 text-sm mt-1">
                All compliance items are current
              </p>
            </div>
          ) : (
            <div className="divide-y divide-brand-border dark:divide-earth-700">
              {sortedAlerts.map((alert) => {
                const daysLeft = alert.days_until_due;
                const isOverdue = alert.status === 'overdue';
                const isCritical = alert.severity === 'critical';

                return (
                  <div
                    key={alert.id}
                    className={clsx(
                      'px-6 py-4 hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors',
                      isOverdue && 'bg-red-50/30 dark:bg-red-900/10'
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <span
                            className={clsx(
                              'px-2 py-1 rounded text-xs font-semibold',
                              isCritical
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200'
                                : alert.severity === 'high'
                                  ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200'
                                  : alert.severity === 'medium'
                                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'
                                    : 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-brand-accent-light/80'
                            )}
                          >
                            {alert.severity.toUpperCase()}
                          </span>
                          <span className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70 uppercase">
                            {alert.type}
                          </span>
                        </div>
                        <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                          {alert.title}
                        </h3>
                        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                          {alert.description}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="flex items-center gap-1 text-sm font-medium mb-1">
                          <CalendarDays className="w-4 h-4" />
                          {isOverdue ? (
                            <span className="text-red-600 dark:text-red-400">
                              {Math.abs(daysLeft)} days overdue
                            </span>
                          ) : (
                            <span className="text-brand-dark dark:text-brand-cream">
                              {daysLeft} days
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                          Due: {new Date(alert.due_date).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
