/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Tooltip - Smart tooltip system for first-time user guidance
 *
 * Features:
 * - Shows only once per user (tracked via OnboardingContext)
 * - Multiple positioning options
 * - Accessible (ARIA compliant)
 * - Animated appearance
 * - Can be permanently dismissed
 */
import { useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { X, Lightbulb } from 'lucide-react';
import { useOnboarding } from '../../contexts/OnboardingContext';
import clsx from 'clsx';
import { t } from '@/i18n'

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  id: string; // Unique ID for tracking dismissal
  children: ReactNode; // Element to attach tooltip to
  content: string; // Tooltip message
  title?: string; // Optional title
  position?: TooltipPosition;
  showOnce?: boolean; // If true, only shows once per user (default: true)
  delay?: number; // Delay before showing (ms)
  persistent?: boolean; // If true, stays visible until dismissed
  showArrow?: boolean; // Show arrow pointing to element
  className?: string;
}

export default function Tooltip({
  id,
  children,
  content,
  title,
  position = 'bottom',
  showOnce = true,
  delay = 500,
  persistent = true,
  showArrow = true,
  className,
}: TooltipProps): React.ReactElement {
  const { showTooltips, isTooltipDismissed, dismissTooltip } = useOnboarding();
  const [isVisible, setIsVisible] = useState(false);
  const [hasShown, setHasShown] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | null>(null);

  // Check if tooltip should be shown
  const shouldShow = showTooltips && (!showOnce || !isTooltipDismissed(id)) && !hasShown;

  // Show tooltip after delay on mount (for persistent tooltips)
  useEffect(() => {
    if (persistent && shouldShow) {
      timeoutRef.current = window.setTimeout(() => {
        setIsVisible(true);
        if (showOnce) {
          setHasShown(true);
        }
      }, delay);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [persistent, shouldShow, delay, showOnce]);

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
    if (showOnce) {
      dismissTooltip(id);
    }
  }, [id, showOnce, dismissTooltip]);

  const handleMouseEnter = useCallback(() => {
    if (!persistent && shouldShow) {
      timeoutRef.current = window.setTimeout(() => {
        setIsVisible(true);
      }, delay);
    }
  }, [persistent, shouldShow, delay]);

  const handleMouseLeave = useCallback(() => {
    if (!persistent) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setIsVisible(false);
    }
  }, [persistent]);

  // Position classes
  const positionClasses: Record<TooltipPosition, string> = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrowClasses: Record<TooltipPosition, string> = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-lsc-orange border-x-transparent border-b-transparent',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-lsc-orange border-x-transparent border-t-transparent',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-lsc-orange border-y-transparent border-r-transparent',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-lsc-orange border-y-transparent border-l-transparent',
  };

  return (
    <div
      ref={triggerRef}
      className={clsx('relative inline-block', className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}

      {isVisible && (
        <div
          className={clsx(
            'absolute z-50 w-72 animate-in fade-in zoom-in-95 duration-200',
            positionClasses[position]
          )}
          role="tooltip"
          aria-live="polite"
        >
          <div className="relative bg-lsc-orange dark:bg-lsc-orange text-white rounded-xl shadow-lg overflow-hidden">
            {/* Header with dismiss */}
            <div className="flex items-start gap-2 p-3 pb-0">
              <Lightbulb className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                {title && (
                  <p className="font-semibold text-sm">{title}</p>
                )}
              </div>
              <button
                onClick={handleDismiss}
                className="p-1 hover:bg-lsc-white dark:bg-earth-800/20 rounded-full transition-colors"
                aria-label={t('aria.onboarding.dismissTip')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="px-3 pb-3 pt-1">
              <p className="text-sm text-white/90">{content}</p>
            </div>

            {/* "Got it" button */}
            <div className="px-3 pb-3">
              <button
                onClick={handleDismiss}
                className="w-full py-1.5 bg-lsc-white dark:bg-earth-800/20 hover:bg-lsc-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                Got it
              </button>
            </div>
          </div>

          {/* Arrow */}
          {showArrow && (
            <div
              className={clsx(
                'absolute w-0 h-0 border-8',
                arrowClasses[position]
              )}
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Inline tooltip trigger that shows on hover
 */
interface TooltipTriggerProps {
  id: string;
  content: string;
  title?: string;
  children: ReactNode;
  position?: TooltipPosition;
}

export function TooltipTrigger({
  id,
  content,
  title,
  children,
  position = 'top',
}: TooltipTriggerProps): React.ReactElement {
  return (
    <Tooltip
      id={id}
      content={content}
      {...(title !== undefined ? { title } : {})}
      position={position}
      persistent={false}
      showOnce={false}
    >
      {children}
    </Tooltip>
  );
}
