/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Decision Help Hint Component
 *
 * Provides contextual hints and guidance on form fields to help users
 * make informed decisions. Reduces decision paralysis by offering
 * recommendations and common choices.
 *
 * Features:
 * - Inline hints with recommendations
 * - Expandable detailed explanations
 * - Usage statistics ("Most users choose...")
 * - Respects focusMode (hides if distracting)
 * - Respects simplifiedChoices (hides advanced options)
 *
 * @module DecisionHelpHint
 */

import { useState, ReactNode } from 'react';
import { HelpCircle, TrendingUp, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { useAccessibility } from '../hooks/useAccessibility';
import { clsx } from '../../../utils/helpers';
import { t } from '@/i18n'

/**
 * Hint type classification
 */
export type HintType = 'info' | 'recommendation' | 'popular' | 'tip' | 'warning';

/**
 * Props for DecisionHelpHint component
 */
export interface DecisionHelpHintProps {
  /** Hint text (required) */
  hint: string;

  /** Detailed explanation (expandable) */
  details?: string | ReactNode;

  /** Type of hint */
  type?: HintType;

  /** Recommended value (if applicable) */
  recommendedValue?: string;

  /** Percentage of users who choose a specific option */
  popularityPercent?: number;

  /** Whether to show inline or as tooltip */
  display?: 'inline' | 'tooltip';

  /** Whether the hint is for an advanced option */
  isAdvanced?: boolean;

  /** Custom icon */
  icon?: ReactNode;

  /** CSS classes */
  className?: string;
}

/**
 * Get icon based on hint type
 */
function getHintIcon(type: HintType): ReactNode {
  switch (type) {
    case 'recommendation':
      return <Lightbulb className="w-4 h-4" aria-hidden="true" />;
    case 'popular':
      return <TrendingUp className="w-4 h-4" aria-hidden="true" />;
    case 'tip':
      return <Lightbulb className="w-4 h-4" aria-hidden="true" />;
    case 'warning':
      return <HelpCircle className="w-4 h-4" aria-hidden="true" />;
    case 'info':
    default:
      return <HelpCircle className="w-4 h-4" aria-hidden="true" />;
  }
}

/**
 * Get color classes based on hint type
 */
function getHintColors(type: HintType): string {
  switch (type) {
    case 'recommendation':
      return 'bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700 text-lsc-rose dark:text-lsc-rose-light';
    case 'popular':
      return 'bg-category-50 dark:bg-category-900/20 border-category-200 dark:border-category-800 text-category-700 dark:text-category-400';
    case 'tip':
      return 'bg-status-success-50 dark:bg-status-success-900/20 border-status-success-200 dark:border-status-success-800 text-status-success-700 dark:text-status-success-400';
    case 'warning':
      return 'bg-status-warning-50 dark:bg-status-warning-900/20 border-status-warning-200 dark:border-status-warning-800 text-status-warning-700 dark:text-status-warning-400';
    case 'info':
    default:
      return 'bg-lsc-cream/50 dark:bg-earth-700/50 border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70';
  }
}

/**
 * Decision Help Hint Component
 *
 * Provides contextual assistance for form fields, helping users make
 * informed decisions without feeling overwhelmed.
 *
 * @example
 * ```tsx
 * <DecisionHelpHint
 *   hint="Most users prefer email notifications"
 *   type="popular"
 *   popularityPercent={78}
 *   details="Email notifications are sent once daily and can be easily managed."
 * />
 * ```
 */
export function DecisionHelpHint({
  hint,
  details,
  type = 'info',
  recommendedValue,
  popularityPercent,
  display = 'inline',
  isAdvanced = false,
  icon,
  className,
}: DecisionHelpHintProps) {
  const { settings } = useAccessibility();
  const [isExpanded, setIsExpanded] = useState(false);

  // Hide hints in focus mode if they might be distracting
  if (settings.focusMode && type === 'info') {
    return null;
  }

  // Hide advanced hints if simplified choices is enabled
  if (settings.simplifiedView && isAdvanced) {
    return null;
  }

  const hintIcon = icon || getHintIcon(type);
  const hintColors = getHintColors(type);

  /**
   * Render inline hint
   */
  if (display === 'inline') {
    return (
      <div
        className={clsx(
          'mt-2 p-3 rounded-xl border text-sm',
          hintColors,
          className
        )}
        role="note"
      >
        <div className="flex items-start gap-2">
          <div className="flex-shrink-0 mt-0.5">
            {hintIcon}
          </div>

          <div className="flex-1">
            {/* Main hint text */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium">{hint}</span>

              {/* Recommended value badge */}
              {recommendedValue && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-current/10">
                  Recommended: {recommendedValue}
                </span>
              )}

              {/* Popularity indicator */}
              {popularityPercent !== undefined && popularityPercent > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-current/10">
                  <TrendingUp className="w-3 h-3" aria-hidden="true" />
                  {popularityPercent}% choose this
                </span>
              )}
            </div>

            {/* Expandable details */}
            {details && (
              <>
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="flex items-center gap-1 mt-2 text-xs font-medium hover:underline focus:outline-none focus:underline"
                  aria-expanded={isExpanded}
                  aria-controls="hint-details"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                      <span>Show less</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                      <span>Learn more</span>
                    </>
                  )}
                </button>

                {isExpanded && (
                  <div
                    id="hint-details"
                    className={clsx(
                      'mt-2 pt-2 border-t border-current/20 text-xs leading-relaxed',
                      !settings.reduceMotion && 'motion-safe:animate-fade-in'
                    )}
                  >
                    {typeof details === 'string' ? <p>{details}</p> : details}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  /**
   * Render tooltip hint
   */
  return (
    <div className={clsx('inline-flex items-center group relative', className)}>
      <button
        type="button"
        className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded-full"
        aria-label={t('aria.accessibility.showHint')}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        onFocus={() => setIsExpanded(true)}
        onBlur={() => setIsExpanded(false)}
      >
        {hintIcon}
      </button>

      {/* Tooltip */}
      {isExpanded && (
        <div
          role="tooltip"
          className={clsx(
            'absolute left-0 top-full mt-2 z-50',
            'w-64 p-3 rounded-xl border shadow-lg',
            hintColors,
            !settings.reduceMotion && 'motion-safe:animate-fade-in'
          )}
        >
          <div className="text-xs space-y-2">
            <p className="font-medium">{hint}</p>

            {recommendedValue && (
              <p className="text-xs opacity-90">
                Recommended: <span className="font-medium">{recommendedValue}</span>
              </p>
            )}

            {popularityPercent !== undefined && popularityPercent > 0 && (
              <p className="text-xs opacity-90 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" aria-hidden="true" />
                {popularityPercent}% of users choose this
              </p>
            )}

            {details && (
              <div className="pt-2 border-t border-current/20">
                {typeof details === 'string' ? <p>{details}</p> : details}
              </div>
            )}
          </div>

          {/* Tooltip arrow */}
          <div className="absolute -top-1 left-4 w-2 h-2 rotate-45 border-l border-t bg-inherit border-inherit" />
        </div>
      )}
    </div>
  );
}

/**
 * Field wrapper with integrated decision help
 *
 * @example
 * ```tsx
 * <FieldWithHint
 *   label="Email Notifications"
 *   hint="Most users prefer daily digest emails"
 *   type="popular"
 * >
 *   <input type="checkbox" />
 * </FieldWithHint>
 * ```
 */
export interface FieldWithHintProps {
  /** Field label */
  label: string;

  /** Field description */
  description?: string;

  /** Field content (input, select, etc.) */
  children: ReactNode;

  /** Hint configuration */
  hint?: string;

  /** Hint details */
  hintDetails?: string | ReactNode;

  /** Hint type */
  hintType?: HintType;

  /** Recommended value */
  recommendedValue?: string;

  /** Popularity percentage */
  popularityPercent?: number;

  /** Whether field is required */
  required?: boolean;

  /** Error message */
  error?: string;

  /** CSS classes */
  className?: string;
}

export function FieldWithHint({
  label,
  description,
  children,
  hint,
  hintDetails,
  hintType = 'info',
  recommendedValue,
  popularityPercent,
  required = false,
  error,
  className,
}: FieldWithHintProps) {
  return (
    <div className={clsx('space-y-2', className)}>
      {/* Label */}
      <label className="block">
        <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
          {label}
          {required && <span className="text-status-danger-500 ml-1" aria-label={t('aria.addRoleModal.required')}>*</span>}
        </span>

        {description && (
          <span className="block text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
            {description}
          </span>
        )}
      </label>

      {/* Field content */}
      {children}

      {/* Decision help hint */}
      {hint && (
        <DecisionHelpHint
          hint={hint}
          details={hintDetails}
          type={hintType}
          {...(recommendedValue !== undefined ? { recommendedValue } : {})}
          {...(popularityPercent !== undefined ? { popularityPercent } : {})}
        />
      )}

      {/* Error message */}
      {error && (
        <p className="text-sm text-status-danger-600 dark:text-status-danger-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default DecisionHelpHint;
