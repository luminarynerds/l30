/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Flag, CheckCircle, XCircle, AlertTriangle, Clock, Eye } from 'lucide-react';
import api from '../../api/api';
import toast from 'react-hot-toast';
import { useTranslation} from '@/i18n'

interface ContentFlag {
  id: number;
  article_id: number;
  reason: string;
  description: string;
  status: string;
  flagged_by_id: number;
  reviewed_by_id: number | null;
  created_at: string;
  reviewed_at: string | null;
  reviewer_notes: string | null;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; icon: React.ElementType }> = {
  pending: { bg: 'bg-status-warning-100 dark:bg-status-warning-900/30', text: 'text-status-warning-800 dark:text-status-warning-300', icon: Clock },
  under_review: { bg: 'bg-earth-100 dark:bg-earth-800/30', text: 'text-earth-800 dark:text-lsc-rose-light', icon: Eye },
  resolved: { bg: 'bg-status-success-100 dark:bg-status-success-900/30', text: 'text-status-success-800 dark:text-status-success-300', icon: CheckCircle },
  dismissed: { bg: 'bg-earth-100 dark:bg-earth-700', text: 'text-earth-800 dark:text-earth-300', icon: XCircle },
};

const REASON_LABELS: Record<string, string> = {
  outdated: 'Outdated Information',
  incorrect: 'Incorrect Information',
  unclear: 'Unclear or Confusing',
  incomplete: 'Incomplete',
  other: 'Other',
};

export default function ContentFlagsReview() {
  const { t } = useTranslation()
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [resolveStatus, setResolveStatus] = useState<string>('resolved');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const queryClient = useQueryClient();

  const { data: flags, isLoading } = useQuery({
    queryKey: ['content-flags', statusFilter],
    queryFn: async () => {
      const response = await api.get('/staff-knowledge/flags', {
        params: { status: statusFilter || undefined },
      });
      return response.data as ContentFlag[];
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ flagId, status, notes }: { flagId: number; status: string; notes: string }) => {
      await api.put(`/staff-knowledge/flags/${flagId}`, {
        status,
        reviewer_notes: notes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-flags'] });
      setResolvingId(null);
      setReviewerNotes('');
      toast.success(t('toast.knowledge-base.flagResolved'));
    },
    onError: () => {
      toast.error(t('components.knowledgeBase.contentFlagsReview.failedToResolveFlag'));
    },
  });

  const statuses = [
    { value: 'pending', label: 'Pending', count: 0 },
    { value: 'under_review', label: 'Under Review', count: 0 },
    { value: 'resolved', label: 'Resolved', count: 0 },
    { value: 'dismissed', label: 'Dismissed', count: 0 },
    { value: '', label: 'All', count: 0 },
  ];

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-status-warning-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Flag className="w-6 h-6 text-status-warning-500" />
        <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">{t('components.knowledgeBase.contentFlagsReview.contentFlagsForReview')}</h2>
      </div>

      {/* Status Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {statuses.map(s => (
          <button
            key={s.value}
            onClick={() => setStatusFilter(s.value)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition ${
              statusFilter === s.value
                ? 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300 border border-status-warning-200 dark:border-status-warning-800'
                : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Flags List */}
      {!flags || flags.length === 0 ? (
        <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-lsc-border dark:border-earth-700">
          <Flag className="w-12 h-12 text-earth-300 dark:text-earth-600 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {statusFilter === 'pending' ? 'No pending flags. Content is up to date!' : 'No flags matching this filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {flags.map(flag => {
            const style = (STATUS_STYLES[flag.status] ?? STATUS_STYLES.pending)!;
            const StatusIcon = style.icon;

            return (
              <div
                key={flag.id}
                className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-5"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}>
                      <StatusIcon className="w-3 h-3" />
                      {flag.status.replace('_', ' ')}
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      flag.reason === 'outdated' ? 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300' :
                      flag.reason === 'incorrect' ? 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300' :
                      'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-200'
                    }`}>
                      {REASON_LABELS[flag.reason] || flag.reason}
                    </div>
                  </div>
                  <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0">
                    {new Date(flag.created_at).toLocaleDateString()}
                  </span>
                </div>

                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{flag.description}</p>

                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                  Article ID: #{flag.article_id}
                </p>

                {/* Reviewer notes (if resolved) */}
                {flag.reviewer_notes && (
                  <div className="bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg p-3 mb-4">
                    <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Reviewer Notes:</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{flag.reviewer_notes}</p>
                    {flag.reviewed_at && (
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                        Reviewed on {new Date(flag.reviewed_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}

                {/* Resolve form */}
                {flag.status === 'pending' && resolvingId === flag.id && (
                  <div className="border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-4 bg-status-warning-50 dark:bg-status-warning-900/10">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          Resolution
                        </label>
                        <select
                          value={resolveStatus}
                          onChange={e => setResolveStatus(e.target.value)}
                          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-status-warning-500"
                        >
                          <option value="resolved">Resolved - Content Updated</option>
                          <option value="dismissed">{t('components.knowledgeBase.contentFlagsReview.dismissedNoActionNeeded')}</option>
                          <option value="under_review">{t('components.knowledgeBase.contentFlagsReview.underReviewNeedsMoreInvestigation')}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          Notes
                        </label>
                        <textarea
                          value={reviewerNotes}
                          onChange={e => setReviewerNotes(e.target.value)}
                          placeholder={t('components.knowledgeBase.contentFlagsReview.describeWhatActionWasTaken')}
                          rows={3}
                          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-status-warning-500"
                        />
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => resolveMutation.mutate({
                            flagId: flag.id,
                            status: resolveStatus,
                            notes: reviewerNotes,
                          })}
                          disabled={resolveMutation.isPending}
                          className="px-4 py-2 bg-status-warning-600 hover:bg-status-warning-700 disabled:bg-earth-400 text-white rounded-lg font-medium transition"
                        >
                          Submit Resolution
                        </button>
                        <button
                          onClick={() => { setResolvingId(null); setReviewerNotes(''); }}
                          className="px-4 py-2 bg-earth-200 dark:bg-earth-600 hover:bg-earth-300 dark:hover:bg-earth-500 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-lg font-medium transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {flag.status === 'pending' && resolvingId !== flag.id && (
                  <button
                    onClick={() => { setResolvingId(flag.id); setReviewerNotes(''); setResolveStatus('resolved'); }}
                    className="px-4 py-2 bg-status-warning-100 dark:bg-status-warning-900/30 hover:bg-status-warning-200 dark:hover:bg-status-warning-900/40 text-status-warning-700 dark:text-status-warning-300 rounded-lg font-medium text-sm transition flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Review &amp; Resolve
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
