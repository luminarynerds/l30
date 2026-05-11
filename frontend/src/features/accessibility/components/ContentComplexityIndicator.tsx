/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
/**
 * Content Complexity Indicator
 *
 * Displays visual indicators for content complexity, reading time,
 * and sensory warnings. Helps users with anxiety or cognitive
 * processing differences make informed decisions before engaging.
 */

import { useMemo } from 'react';
import { Clock, Brain, Volume2, Zap, Eye, AlertTriangle } from 'lucide-react';
import { t } from '@/i18n'

type ComplexityLevel = 'simple' | 'moderate' | 'complex';

interface ContentMetrics {
  /** Word count of the content */
  wordCount?: number;
  /** Estimated reading time in minutes */
  readingTimeMinutes?: number;
  /** Complexity level */
  complexity?: ComplexityLevel;
  /** Has video content */
  hasVideo?: boolean;
  /** Has audio content */
  hasAudio?: boolean;
  /** Has animations */
  hasAnimations?: boolean;
  /** Has flashing/strobing content */
  hasFlashing?: boolean;
  /** Has auto-playing media */
  hasAutoplay?: boolean;
  /** Custom sensory warnings */
  sensoryWarnings?: string[];
}

interface ContentComplexityIndicatorProps {
  /** Content metrics to display */
  metrics: ContentMetrics;
  /** Display variant */
  variant?: 'badge' | 'card' | 'inline';
  /** Show all details or just summary */
  detailed?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Calculate complexity from word count if not provided
 */
function estimateComplexity(wordCount: number): ComplexityLevel {
  if (wordCount < 300) return 'simple';
  if (wordCount < 1000) return 'moderate';
  return 'complex';
}

/**
 * Calculate reading time from word count (average 200 wpm)
 */
function estimateReadingTime(wordCount: number): number {
  return Math.ceil(wordCount / 200);
}

/**
 * Get complexity styling
 */
function getComplexityStyles(complexity: ComplexityLevel) {
  switch (complexity) {
    case 'simple':
      return {
        bg: 'bg-status-success-100 dark:bg-status-success-900/30',
        text: 'text-status-success-700 dark:text-status-success-300',
        border: 'border-status-success-200 dark:border-status-success-800',
        label: 'Easy read',
        icon: Brain,
      };
    case 'moderate':
      return {
        bg: 'bg-status-warning-100 dark:bg-status-warning-900/30',
        text: 'text-status-warning-700 dark:text-status-warning-300',
        border: 'border-status-warning-200 dark:border-status-warning-800',
        label: 'Moderate',
        icon: Brain,
      };
    case 'complex':
      return {
        bg: 'bg-category-100 dark:bg-category-900/30',
        text: 'text-category-700 dark:text-category-300',
        border: 'border-category-200 dark:border-category-800',
        label: 'In-depth',
        icon: Brain,
      };
  }
}

export function ContentComplexityIndicator({
  metrics,
  variant = 'badge',
  detailed = false,
  className = '',
}: ContentComplexityIndicatorProps) {
  const {
    wordCount,
    readingTimeMinutes,
    complexity: providedComplexity,
    hasVideo,
    hasAudio,
    hasAnimations,
    hasFlashing,
    hasAutoplay,
    sensoryWarnings = [],
  } = metrics;

  // Calculate derived values
  const calculatedMetrics = useMemo(() => {
    const words = wordCount || 0;
    const complexity = providedComplexity || (words > 0 ? estimateComplexity(words) : 'simple');
    const readingTime = readingTimeMinutes || (words > 0 ? estimateReadingTime(words) : 0);

    return { words, complexity, readingTime };
  }, [wordCount, providedComplexity, readingTimeMinutes]);

  const complexityStyles = getComplexityStyles(calculatedMetrics.complexity);
  const hasSensoryContent = hasVideo || hasAudio || hasAnimations || hasFlashing || hasAutoplay;
  const allWarnings = [
    ...(hasFlashing ? ['Contains flashing content'] : []),
    ...(hasAutoplay ? ['Auto-playing media'] : []),
    ...sensoryWarnings,
  ];

  // Badge variant - minimal display
  if (variant === 'badge') {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        {/* Complexity badge */}
        <span
          className={`complexity-indicator ${complexityStyles.bg} ${complexityStyles.text} inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium`}
        >
          <complexityStyles.icon className="w-3 h-3" aria-hidden="true" />
          {complexityStyles.label}
        </span>

        {/* Reading time */}
        {calculatedMetrics.readingTime > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {calculatedMetrics.readingTime} min
          </span>
        )}

        {/* Sensory warning indicator */}
        {hasSensoryContent && (
          <span
            className="inline-flex items-center gap-1 text-xs text-status-warning-600 dark:text-status-warning-400"
            title={allWarnings.join(', ')}
          >
            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
          </span>
        )}
      </div>
    );
  }

  // Inline variant - text-based
  if (variant === 'inline') {
    return (
      <span className={`text-sm text-lsc-dark/70 dark:text-lsc-cream/70 ${className}`}>
        {complexityStyles.label} read
        {calculatedMetrics.readingTime > 0 && ` · ${calculatedMetrics.readingTime} min`}
        {hasSensoryContent && ' · Contains media'}
      </span>
    );
  }

  // Card variant - detailed display
  return (
    <div
      className={`p-4 rounded-lg border ${complexityStyles.border} ${complexityStyles.bg} ${className}`}
      role="region"
      aria-label={t('aria.accessibility.contentInformation')}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <complexityStyles.icon
            className={`w-5 h-5 ${complexityStyles.text}`}
            aria-hidden="true"
          />
          <span className={`font-medium ${complexityStyles.text}`}>
            {complexityStyles.label}
          </span>
        </div>
        {calculatedMetrics.readingTime > 0 && (
          <div className="flex items-center gap-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            <Clock className="w-4 h-4" aria-hidden="true" />
            <span>{calculatedMetrics.readingTime} min read</span>
          </div>
        )}
      </div>

      {detailed && (
        <>
          {/* Word count */}
          {calculatedMetrics.words > 0 && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
              {calculatedMetrics.words.toLocaleString()} words
            </p>
          )}

          {/* Media indicators */}
          {hasSensoryContent && (
            <div className="flex flex-wrap gap-2 mb-3">
              {hasVideo && (
                <span className="inline-flex items-center gap-1 text-xs bg-lsc-white/50 dark:bg-black/20 px-2 py-1 rounded">
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  Video
                </span>
              )}
              {hasAudio && (
                <span className="inline-flex items-center gap-1 text-xs bg-lsc-white/50 dark:bg-black/20 px-2 py-1 rounded">
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                  Audio
                </span>
              )}
              {hasAnimations && (
                <span className="inline-flex items-center gap-1 text-xs bg-lsc-white/50 dark:bg-black/20 px-2 py-1 rounded">
                  <Zap className="w-3 h-3" aria-hidden="true" />
                  Animations
                </span>
              )}
            </div>
          )}

          {/* Sensory warnings */}
          {allWarnings.length > 0 && (
            <div
              className="mt-2 p-2 bg-status-warning-50 dark:bg-status-warning-900/20 rounded border border-status-warning-200 dark:border-status-warning-800"
              role="alert"
            >
              <div className="flex items-center gap-2 text-status-warning-700 dark:text-status-warning-300 text-sm font-medium mb-1">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                Sensory information
              </div>
              <ul className="text-xs text-status-warning-600 dark:text-status-warning-400 space-y-0.5 ml-6">
                {allWarnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Hook to calculate content metrics from text
 */
export function useContentMetrics(content: string): ContentMetrics {
  return useMemo(() => {
    if (!content) {
      return { wordCount: 0, complexity: 'simple' as ComplexityLevel, readingTimeMinutes: 0 };
    }

    const words = content.trim().split(/\s+/).filter(Boolean).length;
    const complexity = estimateComplexity(words);
    const readingTimeMinutes = estimateReadingTime(words);

    return { wordCount: words, complexity, readingTimeMinutes };
  }, [content]);
}

export type { ContentMetrics, ComplexityLevel };
export default ContentComplexityIndicator;
