import React from 'react';
import { Activity, AlertCircle, CheckCircle, Clock, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface AuditEntry {
  id: number;
  entity_type: string;
  entity_id: number;
  change_type: 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE';
  created_at: string;
  change_reason?: string;
  changes?: Record<string, any>;
  is_deleted?: boolean;
  deleted_at?: string;
  deletion_reason?: string;
}

interface AuditTrailViewerProps {
  entries: AuditEntry[];
  isLoading?: boolean;
  title?: string;
  subtitle?: string;
  onEntityClick?: (entityType: string, entityId: number) => void;
}

/**
 * Audit trail viewer without blame assignment
 *
 * Shows WHAT changed, WHEN, and WHY - but not necessarily WHO
 * Designed to help learn from mistakes rather than assign blame
 *
 * Features:
 * - Chronological view of changes
 * - Categorized by entity type
 * - Shows change reasons
 * - Highlights deletions and recoveries
 */
export function AuditTrailViewer({
  entries,
  isLoading = false,
  title = 'Audit Trail',
  subtitle = 'Learn from changes made to the system',
  onEntityClick,
}: AuditTrailViewerProps) {
  const { t } = useTranslation()
  const [expandedId, setExpandedId] = React.useState<number | null>(null);
  const [filterType, setFilterType] = React.useState<string | null>(null);

  const getChangeIcon = (changeType: string) => {
    switch (changeType) {
      case 'CREATE':
        return <CheckCircle aria-hidden="true" size={16} className="text-green-600" />;
      case 'UPDATE':
        return <Activity aria-hidden="true" size={16} className="text-brand-accent dark:text-brand-accent-light" />;
      case 'DELETE':
        return <Trash2 aria-hidden="true" size={16} className="text-red-600" />;
      case 'RESTORE':
        return <CheckCircle aria-hidden="true" size={16} className="text-purple-600" />;
      default:
        return <Activity aria-hidden="true" size={16} className="text-earth-600 dark:text-earth-300" />;
    }
  };

  const getChangeLabel = (changeType: string) => {
    switch (changeType) {
      case 'CREATE':
        return 'Created';
      case 'UPDATE':
        return 'Updated';
      case 'DELETE':
        return 'Deleted';
      case 'RESTORE':
        return 'Recovered';
      default:
        return 'Modified';
    }
  };

  const getTypeColor = (changeType: string) => {
    switch (changeType) {
      case 'CREATE':
        return 'bg-green-50 dark:bg-green-900/20';
      case 'UPDATE':
        return 'bg-earth-50 dark:bg-earth-800/20';
      case 'DELETE':
        return 'bg-red-50 dark:bg-red-900/20';
      case 'RESTORE':
        return 'bg-purple-50 dark:bg-purple-900/20';
      default:
        return 'bg-earth-50 dark:bg-earth-900';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  let filteredEntries = entries;
  if (filterType) {
    filteredEntries = entries.filter((e) => e.entity_type === filterType);
  }

  // Get unique entity types for filter
  const entityTypes = Array.from(new Set(entries.map((e) => e.entity_type)));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="motion-safe:animate-spin mr-2">⚙️</div>
        <span className="text-earth-600 dark:text-earth-300">Loading activity...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50">{title}</h2>
        <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{subtitle}</p>
      </div>

      {/* Info Banner */}
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 flex gap-3">
        <AlertCircle aria-hidden="true" className="text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" size={20} />
        <div className="text-sm text-earth-900 dark:text-brand-accent-light/80">
          <p className="font-semibold">📚 Learning from changes</p>
          <p className="text-xs mt-1">
            This audit trail shows what changed and when. It's designed to help
            you understand system activity and learn from any mistakes, not to
            assign blame. Focus on the patterns, not the people.
          </p>
        </div>
      </div>

      {/* Filters */}
      {entityTypes.length > 1 && (
        <div>
          <p className="text-sm font-semibold text-earth-700 dark:text-earth-200 mb-2">Filter by type:</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterType(null)}
              className={`px-3 py-1 text-sm rounded-full transition-colors ${
                filterType === null
                  ? 'bg-brand-accent text-white'
                  : 'bg-earth-200 dark:bg-earth-600 text-earth-800 dark:text-earth-100 hover:bg-earth-300 dark:hover:bg-earth-500'
              }`}
              aria-pressed={filterType === null}
            >
              All
            </button>
            {entityTypes.map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  filterType === type
                    ? 'bg-brand-accent text-white'
                    : 'bg-earth-200 dark:bg-earth-600 text-earth-800 dark:text-earth-100 hover:bg-earth-300 dark:hover:bg-earth-500'
                }`}
                aria-pressed={filterType === type}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      {filteredEntries.length === 0 ? (
        <div className="text-center py-8 text-earth-600 dark:text-earth-300">
          <Clock aria-hidden="true" size={32} className="mx-auto mb-2 opacity-50" />
          <p>{t('components.auditTrailViewer.noActivityToDisplay')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className={`border rounded-lg overflow-hidden transition-colors hover:shadow-md ${getTypeColor(
                entry.change_type
              )}`}
            >
              {/* Summary */}
              <button
                onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                className="w-full px-4 py-3 flex items-start gap-3 hover:bg-white dark:bg-earth-800 hover:bg-opacity-50 transition-colors"
                aria-expanded={expandedId === entry.id}
              >
                {/* Icon */}
                <div className="flex-shrink-0 mt-1">
                  {getChangeIcon(entry.change_type)}
                </div>

                {/* Content */}
                <div className="flex-1 text-left">
                  <div className="flex items-baseline gap-2">
                    <p className="font-semibold text-earth-900 dark:text-earth-50">
                      {entry.entity_type}
                    </p>
                    <span className="text-xs font-medium px-2 py-0.5 bg-white dark:bg-earth-800 rounded text-earth-700 dark:text-earth-200">
                      #{entry.entity_id}
                    </span>
                    <span className="text-xs text-earth-600 dark:text-earth-300">
                      {getChangeLabel(entry.change_type)}
                    </span>
                  </div>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1 flex items-center gap-1">
                    <Clock aria-hidden="true" size={12} />
                    {formatDate(entry.created_at)}
                  </p>
                </div>

                {/* Reason badge */}
                {entry.change_reason && (
                  <div className="text-xs bg-white dark:bg-earth-800 bg-opacity-70 rounded px-2 py-1 text-earth-700 dark:text-earth-200">
                    💡 {entry.change_reason}
                  </div>
                )}
              </button>

              {/* Details */}
              {expandedId === entry.id && (
                <div className="border-t bg-white dark:bg-earth-800 bg-opacity-50 dark:bg-opacity-50 px-4 py-3 space-y-3">
                  {/* Change reason */}
                  {entry.change_reason && (
                    <div>
                      <p className="text-xs font-semibold text-earth-700 dark:text-earth-200 uppercase tracking-wide">
                        Reason for change
                      </p>
                      <p className="text-sm text-earth-900 dark:text-earth-50 mt-1">
                        {entry.change_reason}
                      </p>
                    </div>
                  )}

                  {/* Deletion info */}
                  {entry.is_deleted && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-2">
                      <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                        🗑️ Marked for deletion
                      </p>
                      <p className="text-xs text-red-800 dark:text-red-300 mt-1">
                        Deleted: {new Date(entry.deleted_at!).toLocaleString()}
                      </p>
                      {entry.deletion_reason && (
                        <p className="text-xs text-red-800 dark:text-red-300">
                          Reason: {entry.deletion_reason}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Field changes */}
                  {entry.changes && Object.keys(entry.changes).length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-earth-700 dark:text-earth-200 uppercase tracking-wide">
                        Field changes
                      </p>
                      <div className="mt-2 space-y-1">
                        {Object.entries(entry.changes).map(([field, change]) => (
                          <div key={field} className="text-xs text-earth-700 dark:text-earth-200">
                            <span className="font-mono">{field}</span>:
                            {typeof change === 'object' && change.old !== undefined && (
                              <span className="ml-1">
                                <span className="text-red-600">{change.old}</span>
                                {' → '}
                                <span className="text-green-600">{change.new}</span>
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Click to view entity */}
                  {onEntityClick && (
                    <button
                      onClick={() =>
                        onEntityClick(entry.entity_type, entry.entity_id)
                      }
                      className="w-full mt-2 px-3 py-2 text-xs font-medium text-brand-accent dark:text-brand-accent-light bg-earth-50 dark:bg-earth-800/20 hover:bg-earth-100 rounded"
                    >
                      View {entry.entity_type} Details
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {filteredEntries.length > 0 && (
        <div className="bg-earth-50 dark:bg-earth-900 rounded-lg p-4 text-sm text-earth-700 dark:text-earth-200">
          <p>
            Showing {filteredEntries.length} change{filteredEntries.length !== 1 ? 's' : ''}{' '}
            {filterType && `for ${filterType}`}
          </p>
        </div>
      )}
    </div>
  );
}
