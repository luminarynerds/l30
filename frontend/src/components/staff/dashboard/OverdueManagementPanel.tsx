/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Overdue management table with quick actions.
 * Displays paginated overdue items and allows staff to take action.
 */

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Mail, CheckCircle2 } from 'lucide-react';
import { useOverdueItems, useMarkItemReturned, useSendOverdueNotice } from '@/hooks/useDashboardMetrics';
import { t } from '@/i18n'

interface Props {
  itemsPerPage?: number;
}

const OverdueManagementPanel: React.FC<Props> = ({ itemsPerPage = 20 }) => {
  const [page, setPage] = useState(0);
  const [actionInProgress, setActionInProgress] = useState<number | null>(null);

  // Fetch overdue items
  const { data: overdue, isLoading } = useOverdueItems(page * itemsPerPage, itemsPerPage);

  // Mutations
  const { mutate: markReturned } = useMarkItemReturned();
  const { mutate: sendNotice } = useSendOverdueNotice();

  // Handle mark returned
  const handleMarkReturned = (checkoutId: number) => {
    setActionInProgress(checkoutId);
    markReturned(checkoutId, {
      onSuccess: () => setActionInProgress(null),
      onError: () => setActionInProgress(null),
    });
  };

  // Handle send notice
  const handleSendNotice = (checkoutId: number) => {
    setActionInProgress(checkoutId);
    sendNotice(checkoutId, {
      onSuccess: () => setActionInProgress(null),
      onError: () => setActionInProgress(null),
    });
  };

  const totalPages = Math.ceil((overdue?.total || 0) / itemsPerPage);

  return (
    <div className="divide-y divide-earth-200 dark:divide-earth-700">
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-earth-50 dark:bg-earth-700/50">
            <tr>
              <th scope="col" className="text-left px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Title
              </th>
              <th scope="col" className="text-left px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Patron
              </th>
              <th scope="col" className="text-center px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Days Overdue
              </th>
              <th scope="col" className="text-right px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Fine
              </th>
              <th scope="col" className="text-center px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  <div className="motion-safe:animate-pulse">Loading overdue items...</div>
                </td>
              </tr>
            ) : overdue && overdue.items.length > 0 ? (
              overdue.items.map((item) => (
                <tr
                  key={item.checkout_id}
                  className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50 transition-colors"
                >
                  {/* Title */}
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {item.item_title}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {item.item_author || 'Unknown author'}
                      </p>
                    </div>
                  </td>

                  {/* Patron */}
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {item.patron_name}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {item.patron_email || 'No email'}
                      </p>
                    </div>
                  </td>

                  {/* Days Overdue */}
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                        item.days_overdue > 30
                          ? 'bg-status-danger-100 dark:bg-status-danger-900/20 text-status-danger-800 dark:text-status-danger-200'
                          : 'bg-status-warning-100 dark:bg-status-warning-900/20 text-status-warning-800 dark:text-status-warning-200'
                      }`}
                    >
                      {item.days_overdue} days
                    </span>
                  </td>

                  {/* Fine */}
                  <td className="px-4 py-3 text-right">
                    <div>
                      <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                        ${item.fine_amount.toFixed(2)}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {item.fine_status}
                      </p>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {/* Mark Returned */}
                      <button
                        onClick={() => handleMarkReturned(item.checkout_id)}
                        disabled={actionInProgress === item.checkout_id}
                        title="Mark as returned"
                        className="p-1.5 hover:bg-status-success-100 dark:bg-status-success-900/30 dark:hover:bg-status-success-900/20 text-status-success-600 dark:text-status-success-400 rounded transition-colors disabled:opacity-50"
                        aria-label={t('aria.staff.markAsReturned')}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>

                      {/* Send Notice */}
                      <button
                        onClick={() => handleSendNotice(item.checkout_id)}
                        disabled={actionInProgress === item.checkout_id}
                        title="Send overdue notice"
                        className="p-1.5 hover:bg-earth-100 dark:bg-earth-800/30 dark:hover:bg-earth-800/20 text-lsc-rose dark:text-lsc-rose-light rounded transition-colors disabled:opacity-50"
                        aria-label={t('aria.staff.sendOverdueNotice')}
                      >
                        <Mail className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                  No overdue items
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 bg-earth-50 dark:bg-earth-700/50">
          <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            Page {page + 1} of {totalPages} • {overdue?.total || 0} total items
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="p-1 hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-600 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label={t('aria.account.previousPage')}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="p-1 hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-600 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label={t('aria.account.nextPage')}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OverdueManagementPanel;
