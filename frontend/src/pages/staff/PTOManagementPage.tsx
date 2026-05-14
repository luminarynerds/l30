/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React, { useState, useEffect } from 'react';
import { Calendar, Clock, AlertCircle, CheckCircle, Plus } from 'lucide-react';
import { PTORequestForm, PTORequestData } from '../../components/pto/PTORequestForm';
import { PTOBalanceCard } from '../../components/pto/PTOBalanceCard';
import { PTOCalendarView } from '../../components/pto/PTOCalendarView';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'
import ConfirmDialog from "@/components/ConfirmDialog"

interface PTOBalance {
  vacation: number;
  sick: number;
  personal: number;
  bereavement: number;
  [key: string]: number;
}

interface PTORequest {
  id: number;
  start_date: string;
  end_date: string;
  pto_type: string;
  status: string;
  reason?: string;
}

interface TeamCoverageInfo {
  user_name: string;
  start_date: string;
  end_date: string;
  pto_type: string;
}

export const PTOManagementPage: React.FC = () => {
  const { t } = useTranslation()
  const [showForm, setShowForm] = useState(false);
  const [ptoBalance, setPTOBalance] = useState<PTOBalance>({
    vacation: 0,
    sick: 0,
    personal: 0,
    bereavement: 0,
  });
  const [requests, setRequests] = useState<PTORequest[]>([]);
  const [teamCoverage, setTeamCoverage] = useState<TeamCoverageInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    loadPTOData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPTOData = async () => {
    setLoading(true);
    try {
      const [balanceRes, requestsRes, coverageRes] = await Promise.all([
        fetch(`${API_BASE}/pto/balance`),
        fetch(`${API_BASE}/pto/requests`),
        fetch(`${API_BASE}/pto/team-coverage?start_date=${new Date().toISOString().split('T')[0]}&end_date=${getDateStr(90)}`),
      ]);

      if (balanceRes.ok) {
        const balanceData = await balanceRes.json();
        const balanceMap: PTOBalance = {
          vacation: 0,
          sick: 0,
          personal: 0,
          bereavement: 0,
        };
        balanceData.forEach((b: { pto_type: string; accrued_days: number; used_days: number }) => {
          balanceMap[b.pto_type] = b.accrued_days - b.used_days;
        });
        setPTOBalance(balanceMap);
      }

      if (requestsRes.ok) {
        setRequests(await requestsRes.json());
      }

      if (coverageRes.ok) {
        const coverage = await coverageRes.json();
        setTeamCoverage(coverage.team_members_off || []);
      }
    } catch (err) {
      setError('Failed to load PTO data');
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  };

  const getDateStr = (daysAhead: number): string => {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    return date.toISOString().split('T')[0] ?? '';
  };

  const handleFormSubmit = async (data: PTORequestData) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/pto/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      setSuccess('PTO request submitted successfully!');
      setShowForm(false);
      await loadPTOData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = (requestId: number) => {
    setPendingAction(() => async () => {
      try {
        const response = await fetch(`${API_BASE}/pto/requests/${requestId}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          throw new Error('Failed to cancel request');
        }

        setSuccess('Request cancelled');
        await loadPTOData();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to cancel request');
      }
    });
    setConfirmOpen(true);
  };

  const pendingRequests = requests.filter((r) => ['draft', 'submitted'].includes(r.status));
  const approvedRequests = requests.filter((r) => r.status === 'approved');
  const deniedRequests = requests.filter((r) => r.status === 'denied');

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
            <Calendar className="w-8 h-8 text-lsc-rose" />
            PTO & Time Off
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            Request time off in under a minute. Rest is essential, not weakness.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white font-medium rounded-lg hover:bg-lsc-rose/90"
        >
          <Plus className="w-5 h-5" />
          Request Time Off
        </button>
      </div>

      {/* Success/Error Messages */}
      {error && (
        <div className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-status-danger-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-status-danger-700 dark:text-status-danger-300">{error}</p>
        </div>
      )}
      {success && (
        <div className="p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg flex gap-3">
          <CheckCircle className="w-5 h-5 text-status-success-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-status-success-700 dark:text-status-success-300">{success}</p>
        </div>
      )}

      {/* Quick Request Form */}
      {showForm && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-6 shadow-lg border border-lsc-border dark:border-earth-700">
          <PTORequestForm
            onSubmit={handleFormSubmit}
            isLoading={loading}
            onCancel={() => setShowForm(false)}
            userBalance={ptoBalance}
            teamCoverage={teamCoverage}
          />
        </div>
      )}

      {/* Two-Column Layout: Balance + Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Balance and Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* PTO Balance Cards */}
          <div className="space-y-3">
            <h2 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">Your PTO Balance</h2>
            <PTOBalanceCard />
          </div>

          {/* Team at a Glance */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-status-warning-600" />
              Team Calendar Peek
            </h3>
            {teamCoverage.length > 0 ? (
              <ul className="space-y-2 text-sm">
                {teamCoverage.slice(0, 5).map((person, idx) => (
                  <li key={idx} className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    <span className="font-medium">{person.user_name}</span>
                    <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-xs ml-1">
                      {person.start_date} to {person.end_date}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('pTOManagement.noTeamMembersOutUpcoming')}</p>
            )}
          </div>
        </div>

        {/* Right Column: Calendar and Requests */}
        <div className="lg:col-span-2 space-y-6">
          {/* Calendar View */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow border border-lsc-border dark:border-earth-700">
            <h2 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <PTOCalendarView requests={[]} />
          </div>

          {/* Requests Summary */}
          <div className="space-y-3">
            {/* Pending Requests */}
            {pendingRequests.length > 0 && (
              <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
                <h3 className="font-serif font-bold text-earth-900 dark:text-earth-200 mb-3">
                  Pending Approval ({pendingRequests.length})
                </h3>
                <div className="space-y-2">
                  {pendingRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between p-2 bg-lsc-white dark:bg-earth-800 rounded">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                          {req.start_date} to {req.end_date}
                        </p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{req.pto_type}</p>
                      </div>
                      <button
                        onClick={() => handleCancelRequest(req.id)}
                        className="text-xs px-2 py-1 text-status-danger-600 hover:text-status-danger-700 dark:text-status-danger-400"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Approved Requests */}
            {approvedRequests.length > 0 && (
              <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4">
                <h3 className="font-serif font-bold text-status-success-900 dark:text-status-success-100 mb-3">
                  Approved ({approvedRequests.length})
                </h3>
                <div className="space-y-2">
                  {approvedRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between p-2 bg-lsc-white dark:bg-earth-800 rounded">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                          {req.start_date} to {req.end_date}
                        </p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{req.pto_type}</p>
                      </div>
                      <span className="text-xs font-medium text-status-success-600 dark:text-status-success-400">Approved ✓</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Denied Requests */}
            {deniedRequests.length > 0 && (
              <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-4">
                <h3 className="font-serif font-bold text-status-danger-900 dark:text-status-danger-100 mb-3">
                  Not Approved ({deniedRequests.length})
                </h3>
                <div className="space-y-2">
                  {deniedRequests.map((req) => (
                    <div key={req.id} className="p-2 bg-lsc-white dark:bg-earth-800 rounded">
                      <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        {req.start_date} to {req.end_date}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{req.pto_type}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {requests.length === 0 && (
              <div className="p-6 bg-earth-50 dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg text-center">
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  No PTO requests yet. Ready to request time off?
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Cancel this request?"
        message="Are you sure you want to cancel this PTO request?"
        confirmText="Cancel Request"
        confirmVariant="warning"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </div>
  );
};