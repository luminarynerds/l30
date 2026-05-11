/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';
import { ChevronDown, Clock, Undo2 } from 'lucide-react';
import { useTranslation } from '@/i18n';

interface HistoryEntry {
  id: number;
  version_number: number;
  change_type: 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE';
  created_at: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  changes?: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  entity_state?: Record<string, any>;
  change_reason?: string;
}

interface VersionHistoryProps {
  entityType: string;
  entityId: number;
  history: HistoryEntry[];
  isLoading?: boolean;
  onRestore?: (versionNumber: number) => void;
}

/**
 * Version history viewer for entities
 *
 * Shows:
 * - Complete change history
 * - Field-level changes
 * - Point-in-time snapshots
 * - Restore options
 */
export function VersionHistory({
  entityType,
  entityId: _entityId,
  history,
  isLoading = false,
  onRestore,
}: VersionHistoryProps) {
  const { language } = useTranslation();
  const [expandedVersion, setExpandedVersion] = React.useState<number | null>(null);

  const getChangeIcon = (changeType: string) => {
    switch (changeType) {
      case 'CREATE':
        return '➕';
      case 'UPDATE':
        return '✏️';
      case 'DELETE':
        return '🗑️';
      case 'RESTORE':
        return '↩️';
      default:
        return '📝';
    }
  };

  const getChangeColor = (changeType: string) => {
    switch (changeType) {
      case 'CREATE':
        return 'bg-status-success-50 dark:bg-status-success-900/20 border-status-success-200 dark:border-status-success-800';
      case 'UPDATE':
        return 'bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700';
      case 'DELETE':
        return 'bg-status-danger-50 dark:bg-status-danger-900/20 border-status-danger-200 dark:border-status-danger-800';
      case 'RESTORE':
        return 'bg-category-50 dark:bg-category-900/20 border-category-200 dark:border-category-800';
      default:
        return 'bg-earth-50 dark:bg-earth-900 border-lsc-border dark:border-earth-700';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(language, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="motion-safe:animate-spin">⚙️</div>
        <span className="ml-2 text-lsc-dark/70 dark:text-lsc-cream/70">Loading history...</span>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">
        <Clock size={32} className="mx-auto mb-2 opacity-50" />
        <p>No change history available for this {entityType.toLowerCase()}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="mb-4">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Version History</h3>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Total versions: {history.length}
        </p>
      </div>

      <div className="space-y-2">
        {history.map((entry) => (
          <div
            key={entry.id}
            className={`border rounded-lg p-4 ${getChangeColor(entry.change_type)} transition-colors`}
          >
            {/* Header */}
            <button
              onClick={() => setExpandedVersion(
                expandedVersion === entry.version_number ? null : entry.version_number
              )}
              className="w-full flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3 flex-1">
                <span className="text-lg">{getChangeIcon(entry.change_type)}</span>
                <div className="text-left">
                  <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    Version {entry.version_number}
                  </p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatDate(entry.created_at)}
                  </p>
                </div>
                <span className="text-xs font-medium px-2 py-1 bg-lsc-white dark:bg-earth-800 rounded text-lsc-dark/70 dark:text-lsc-cream/70">
                  {entry.change_type}
                </span>
              </div>
              <ChevronDown
                size={20}
                className={`text-lsc-dark/70 dark:text-lsc-cream/70 transition-transform ${
                  expandedVersion === entry.version_number ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Details */}
            {expandedVersion === entry.version_number && (
              <div className="mt-4 space-y-3 pt-4 border-t border-inherit">
                {/* Change reason */}
                {entry.change_reason && (
                  <div>
                    <p className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">
                      Reason
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      {entry.change_reason}
                    </p>
                  </div>
                )}

                {/* Field-level changes */}
                {entry.changes && Object.keys(entry.changes).length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">
                      Changes
                    </p>
                    <div className="mt-2 space-y-2">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {Object.entries(entry.changes).map(([field, change]: [string, any]) => (
                        <div
                          key={field}
                          className="text-sm bg-lsc-white dark:bg-earth-800 bg-opacity-50 rounded p-2"
                        >
                          <p className="font-mono text-lsc-dark/70 dark:text-lsc-cream/70">{field}</p>
                          {typeof change === 'object' && change.old !== undefined && (
                            <div className="text-xs mt-1 space-y-1">
                              <p>
                                <span className="text-status-danger-600">Old:</span>{' '}
                                <span className="font-mono">
                                  {JSON.stringify(change.old)}
                                </span>
                              </p>
                              <p>
                                <span className="text-status-success-600">New:</span>{' '}
                                <span className="font-mono">
                                  {JSON.stringify(change.new)}
                                </span>
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Entity snapshot */}
                {entry.entity_state && Object.keys(entry.entity_state).length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">
                      Full State
                    </p>
                    <pre className="text-xs bg-lsc-white dark:bg-earth-800 bg-opacity-50 rounded p-2 mt-2 overflow-auto max-h-48">
                      {JSON.stringify(entry.entity_state, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Restore button */}
                {onRestore && entry.version_number > 1 && (
                  <button
                    onClick={() => onRestore(entry.version_number)}
                    className="w-full mt-3 px-3 py-2 text-sm font-medium text-lsc-rose dark:text-lsc-rose-light bg-earth-50 dark:bg-earth-800/20 hover:bg-earth-100 rounded flex items-center justify-center gap-2"
                  >
                    <Undo2 size={16} />
                    Restore to this version
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
