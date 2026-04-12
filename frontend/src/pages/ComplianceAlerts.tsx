/**
 * Compliance Alerts Page
 * View all deadline alerts and notifications
 */

import React, { useState } from 'react';
import { useComplianceAlerts } from '../hooks/useComplianceApi';
import {
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Search,
  Bell,
  Archive,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { DeadlineAlert } from '@/types/compliance';
import { useTranslation} from '@/i18n'

type SortField = 'due_date' | 'severity' | 'type';
type SortDirection = 'asc' | 'desc';
type AlertType = DeadlineAlert['type'];
type Severity = DeadlineAlert['severity'];

const ALERT_TYPES: Array<{ value: AlertType; label: string; icon: React.ReactNode }> = [
  { value: 'insurance', label: 'Insurance', icon: '📋' },
  { value: 'certification', label: 'Certification', icon: '🎓' },
  { value: 'inspection', label: 'Inspection', icon: '🔍' },
  { value: 'policy_review', label: 'Policy Review', icon: '📄' },
  { value: 'audit', label: 'Audit', icon: '✅' },
];

const SEVERITY_COLORS: Record<Severity, { bg: string; text: string; border: string }> = {
  critical: { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-200', border: 'border-red-200 dark:border-red-800' },
  high: { bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-200', border: 'border-orange-200 dark:border-orange-800' },
  medium: { bg: 'bg-yellow-50 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-200', border: 'border-yellow-200 dark:border-yellow-800' },
  low: { bg: 'bg-earth-50 dark:bg-earth-800/20', text: 'text-lsc-orange dark:text-lsc-orange-light/80', border: 'border-earth-200 dark:border-earth-700' },
};

export default function ComplianceAlerts(): React.ReactElement {
  const { t } = useTranslation()
  const { data: alerts = [], isLoading, refetch } = useComplianceAlerts();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | AlertType>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in_progress' | 'overdue'>('all');
  const [sortField, setSortField] = useState<SortField>('due_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [archivedAlerts, setArchivedAlerts] = useState<Set<string>>(new Set());
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      toast.success(t('toast.complianceAlerts.alertsUpdated'));
    } catch (_err: unknown) {
      toast.error(t('complianceAlerts.failedToRefreshAlerts'));
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    // Filter out archived alerts
    if (archivedAlerts.has(alert.id)) return false;

    const matchesSearch = alert.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.type.toLowerCase().includes(searchQuery.toLowerCase());

    if (typeFilter !== 'all' && alert.type !== typeFilter) return false;
    if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
    if (statusFilter !== 'all' && alert.status !== statusFilter) return false;

    return matchesSearch;
  });

  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    let compareValue = 0;
    if (sortField === 'due_date') {
      compareValue = new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    } else if (sortField === 'severity') {
      const severityRank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
      compareValue = severityRank[a.severity] - severityRank[b.severity];
    } else if (sortField === 'type') {
      compareValue = a.type.localeCompare(b.type);
    }
    return sortDirection === 'asc' ? compareValue : -compareValue;
  });

  const handleArchive = (alertId: string) => {
    const newArchived = new Set(archivedAlerts);
    newArchived.add(alertId);
    setArchivedAlerts(newArchived);
    toast.success(t('toast.complianceAlerts.alertArchived'));
  };

  const criticalCount = alerts.filter((a) => a.severity === 'critical' && !archivedAlerts.has(a.id)).length;
  const overdueCount = alerts.filter((a) => a.status === 'overdue' && !archivedAlerts.has(a.id)).length;
  const inProgressCount = alerts.filter((a) => a.status === 'in_progress' && !archivedAlerts.has(a.id)).length;

  if (isLoading && !alerts.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 motion-safe:animate-spin text-lsc-orange" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
                <Bell className="w-8 h-8 text-lsc-orange" />
                Compliance Alerts
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                View and manage all deadline alerts and notifications
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 text-white rounded-lg transition-colors"
            >
              {isRefreshing ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Refresh
            </button>
          </div>

          {/* Alert Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 uppercase font-semibold">Total</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {alerts.length - archivedAlerts.size}
              </p>
            </div>
            <div className="bg-red-100 dark:bg-red-900/30 rounded-lg p-3">
              <p className="text-xs text-red-600 dark:text-red-400 uppercase font-semibold">Critical</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{criticalCount}</p>
            </div>
            <div className="bg-orange-100 dark:bg-orange-900/30 rounded-lg p-3">
              <p className="text-xs text-orange-600 dark:text-orange-400 uppercase font-semibold">Overdue</p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{overdueCount}</p>
            </div>
            <div className="bg-earth-100 dark:bg-earth-800/30 rounded-lg p-3">
              <p className="text-xs text-lsc-orange dark:text-lsc-orange-light uppercase font-semibold">In Progress</p>
              <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{inProgressCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
              <input
                type="text"
                placeholder={t('placeholder.complianceAlerts.searchAlerts')}
                aria-label={t('aria.complianceAlerts.searchAlerts')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <select
              value={typeFilter}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Types</option>
              {ALERT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <select
              value={severityFilter}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={statusFilter}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="overdue">Overdue</option>
            </select>
            <select
              value={`${sortField}:${sortDirection}`}
              onChange={(e) => {
                const [field, direction] = e.target.value.split(':');
                setSortField(field as SortField);
                setSortDirection(direction as SortDirection);
              }}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="due_date:asc">Due Date (Soonest)</option>
              <option value="due_date:desc">Due Date (Latest)</option>
              <option value="severity:asc">{t('complianceAlerts.severityLowToHigh')}</option>
              <option value="severity:desc">{t('complianceAlerts.severityHighToLow')}</option>
              <option value="type:asc">Type (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Alerts List */}
        {sortedAlerts.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-600 dark:text-green-400 mx-auto mb-4 opacity-50" />
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">All caught up!</p>
            <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-sm mt-1">
              No active compliance alerts at this time
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedAlerts.map((alert) => {
              const typeInfo = ALERT_TYPES.find((t) => t.value === alert.type);
              const severityInfo = SEVERITY_COLORS[alert.severity];
              const daysLeft = alert.days_until_due;
              const isOverdue = alert.status === 'overdue';

              return (
                <div
                  key={alert.id}
                  className={clsx(
                    'rounded-xl shadow-sm border transition-all',
                    severityInfo.bg,
                    severityInfo.border,
                    'bg-lsc-white dark:bg-earth-800 border-lsc-border dark:border-earth-700 hover:shadow-md'
                  )}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex items-start gap-4 flex-1">
                        <span className="text-3xl">{typeInfo?.icon}</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={clsx(
                              'px-2 py-1 rounded text-xs font-semibold',
                              alert.severity === 'critical'
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200'
                                : alert.severity === 'high'
                                  ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200'
                                  : alert.severity === 'medium'
                                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'
                                    : 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light/80'
                            )}>
                              {alert.severity.toUpperCase()}
                            </span>
                            {isOverdue && (
                              <span className="px-2 py-1 rounded text-xs font-semibold bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200">
                                OVERDUE
                              </span>
                            )}
                            {alert.status === 'in_progress' && (
                              <span className="px-2 py-1 rounded text-xs font-semibold bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light/80">
                                IN PROGRESS
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-lg text-lsc-dark dark:text-lsc-cream">
                            {alert.title}
                          </h3>
                          <p className="text-lsc-dark dark:text-lsc-cream mt-2">
                            {alert.description}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleArchive(alert.id)}
                        className="p-2 text-lsc-dark/40 dark:text-lsc-cream/60 hover:text-lsc-dark/60 dark:text-lsc-cream/60 dark:hover:text-lsc-cream/60 transition-colors"
                        title="Archive alert"
                      >
                        <Archive className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-lsc-border dark:border-earth-700">
                      <div className="flex items-center gap-6">
                        <div>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 uppercase font-semibold">
                            Due Date
                          </p>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mt-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(alert.due_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 uppercase font-semibold">
                            Time Remaining
                          </p>
                          <p className={clsx(
                            'font-medium flex items-center gap-1 mt-1',
                            isOverdue ? 'text-red-600 dark:text-red-400' : 'text-lsc-dark dark:text-lsc-cream'
                          )}>
                            {isOverdue ? (
                              <>
                                <AlertTriangle className="w-4 h-4" />
                                {Math.abs(daysLeft)} days overdue
                              </>
                            ) : (
                              <>
                                <Calendar className="w-4 h-4" />
                                {daysLeft} days
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase">
                        {typeInfo?.label}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
