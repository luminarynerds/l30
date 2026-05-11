/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * GettingStartedChecklist - Progress checklist for new patrons
 *
 * Features:
 * - Tracks completion of first-time actions
 * - Collapsible and dismissible
 * - Progress indicator
 * - Links to relevant pages
 * - Celebratory completion state
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  Circle,
  ChevronDown,
  ChevronUp,
  X,
  User,
  Search,
  Bookmark,
  List,
  Calendar,
  PartyPopper,
  RotateCcw,
} from 'lucide-react';
import { useOnboarding, ChecklistItem } from '../../contexts/OnboardingContext';
import clsx from 'clsx';
import { t } from '@/i18n'

const ICON_MAP: Record<string, React.ReactNode> = {
  user: <User className="w-5 h-5" />,
  search: <Search className="w-5 h-5" />,
  bookmark: <Bookmark className="w-5 h-5" />,
  list: <List className="w-5 h-5" />,
  calendar: <Calendar className="w-5 h-5" />,
};

interface GettingStartedChecklistProps {
  variant?: 'card' | 'sidebar' | 'inline';
  showDismiss?: boolean;
  className?: string;
}

export default function GettingStartedChecklist({
  variant = 'card',
  showDismiss = true,
  className,
}: GettingStartedChecklistProps): React.ReactElement | null {
  const navigate = useNavigate();
  const {
    checklistItems,
    checklistDismissed,
    completeChecklistItem,
    dismissChecklist,
    resetChecklist,
    welcomeWizardCompleted,
    welcomeWizardSkipped,
  } = useOnboarding();

  const [isExpanded, setIsExpanded] = useState(true);

  // Don't show if user hasn't gone through welcome wizard or dismissed checklist
  if (checklistDismissed) return null;
  if (!welcomeWizardCompleted && !welcomeWizardSkipped) return null;

  const completedCount = checklistItems.filter(item => item.completed).length;
  const totalCount = checklistItems.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);
  const isComplete = completedCount === totalCount;

  const handleItemClick = (item: ChecklistItem) => {
    if (!item.completed && item.action) {
      // Mark as completed when navigating
      completeChecklistItem(item.id);
      navigate(item.action);
    } else if (item.action) {
      navigate(item.action);
    }
  };

  if (variant === 'inline') {
    return (
      <InlineChecklist
        items={checklistItems}
        onItemClick={handleItemClick}
        onDismiss={dismissChecklist}
        showDismiss={showDismiss}
        {...(className !== undefined ? { className } : {})}
      />
    );
  }

  return (
    <div
      className={clsx(
        'bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div
        className={clsx(
          'flex items-center justify-between p-4 cursor-pointer hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30 transition-colors',
          isComplete && 'bg-status-success-50 dark:bg-status-success-900/20'
        )}
        onClick={() => setIsExpanded(!isExpanded)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsExpanded(!isExpanded) } }}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-controls="checklist-content"
      >
        <div className="flex items-center gap-3">
          {isComplete ? (
            <div className="p-2 bg-status-success-100 dark:bg-status-success-900/30 rounded-full">
              <PartyPopper className="w-5 h-5 text-status-success-600 dark:text-status-success-400" />
            </div>
          ) : (
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown rounded-full">
              <CheckCircle className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
            </div>
          )}
          <div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {isComplete ? 'All done!' : 'Getting Started'}
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {isComplete
                ? 'You\'ve completed all the basics'
                : `${completedCount} of ${totalCount} completed`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Progress ring */}
          {!isComplete && (
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 -rotate-90">
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  className="text-lsc-cream dark:text-lsc-brown"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  className="text-lsc-rose dark:text-lsc-rose-light"
                  strokeDasharray={`${progressPercent} 100`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                {progressPercent}%
              </span>
            </div>
          )}

          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          ) : (
            <ChevronDown className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-lsc-cream dark:bg-lsc-brown">
        <div
          className={clsx(
            'h-full transition-all duration-500',
            isComplete ? 'bg-status-success-500' : 'bg-lsc-rose'
          )}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Content */}
      {isExpanded && (
        <div id="checklist-content" className="p-4 pt-2">
          {isComplete ? (
            <div className="text-center py-4">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Great job! You're ready to make the most of your library membership.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => resetChecklist()}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Start Over
                </button>
                {showDismiss && (
                  <button
                    onClick={dismissChecklist}
                    className="px-4 py-2 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ul className="space-y-2">
              {checklistItems.map(item => (
                <li key={item.id}>
                  <button
                    onClick={() => handleItemClick(item)}
                    className={clsx(
                      'w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors',
                      item.completed
                        ? 'bg-status-success-50 dark:bg-status-success-900/10'
                        : 'hover:bg-lsc-cream dark:hover:bg-lsc-brown'
                    )}
                  >
                    <div
                      className={clsx(
                        'p-1.5 rounded-full',
                        item.completed
                          ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-600 dark:text-status-success-400'
                          : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70'
                      )}
                    >
                      {item.completed ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        item.icon ? ICON_MAP[item.icon] || <Circle className="w-4 h-4" /> : <Circle className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={clsx(
                          'font-medium',
                          item.completed
                            ? 'text-status-success-700 dark:text-status-success-400 line-through'
                            : 'text-lsc-dark dark:text-lsc-cream'
                        )}
                      >
                        {item.title}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={item.description}>
                        {item.description}
                      </p>
                    </div>
                    {!item.completed && item.action && (
                      <ChevronDown className="w-4 h-4 -rotate-90 text-lsc-dark/30 dark:text-lsc-cream/60" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Dismiss button for non-complete state */}
          {!isComplete && showDismiss && (
            <div className="mt-4 pt-3 border-t border-lsc-border dark:border-earth-700">
              <button
                onClick={dismissChecklist}
                className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-4 h-4" />
                Dismiss checklist
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Compact inline variant for sidebar or narrow spaces
 */
function InlineChecklist({
  items,
  onItemClick,
  onDismiss,
  showDismiss,
  className,
}: {
  items: ChecklistItem[];
  onItemClick: (item: ChecklistItem) => void;
  onDismiss: () => void;
  showDismiss: boolean;
  className?: string;
}): React.ReactElement {
  const completedCount = items.filter(item => item.completed).length;
  const totalCount = items.length;

  return (
    <div className={clsx('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
          Getting Started ({completedCount}/{totalCount})
        </span>
        {showDismiss && (
          <button
            onClick={onDismiss}
            className="p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
            aria-label={t('aria.account.dismiss')}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="flex gap-1">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => onItemClick(item)}
            className={clsx(
              'flex-1 h-2 rounded-full transition-colors',
              item.completed
                ? 'bg-status-success-500'
                : 'bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-rose/30'
            )}
            title={item.title}
            aria-label={`${item.title}: ${item.completed ? 'completed' : 'not completed'}`}
          />
        ))}
      </div>
    </div>
  );
}
