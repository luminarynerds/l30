/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-refresh/only-export-components */
/**
 * Reading Ruler Component
 *
 * A visual line that highlights the current reading position.
 * Helps users with dyslexia, ADHD, or visual processing difficulties
 * maintain their place while reading.
 *
 * Features:
 * - Follows cursor or keyboard focus
 * - Adjustable height and opacity
 * - Respects reduceMotion setting
 * - Keyboard shortcut toggle (Ctrl/Cmd + R)
 * - Can be positioned above, below, or centered on cursor
 *
 * @module ReadingRuler
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAccessibility } from '../hooks/useAccessibility';
import { clsx } from '../../../utils/helpers';

/**
 * Props for ReadingRuler component
 */
export interface ReadingRulerProps {
  /** Whether reading ruler is enabled */
  enabled: boolean;

  /** Ruler height in pixels */
  height?: number;

  /** Ruler opacity (0-100) */
  opacity?: number;

  /** Ruler color */
  color?: string;

  /** Ruler position relative to cursor */
  position?: 'above' | 'center' | 'below';

  /** Offset from cursor in pixels */
  offset?: number;

  /** Whether to show on hover only */
  showOnHoverOnly?: boolean;
}

/**
 * Reading Ruler Component
 *
 * Visual guide that highlights the current line of text being read.
 * Particularly helpful for users with dyslexia or attention difficulties.
 *
 * @example
 * ```tsx
 * <ReadingRuler
 *   enabled={settings.readingGuide}
 *   height={60}
 *   opacity={30}
 * />
 * ```
 */
export function ReadingRuler({
  enabled,
  height = 60,
  opacity = 30,
  color = '#C67C48', // LSC orange
  position = 'center',
  offset = 0,
  showOnHoverOnly = false,
}: ReadingRulerProps) {
  const { settings } = useAccessibility();
  const [isActive, setIsActive] = useState(!showOnHoverOnly);
  const [cursorY, setCursorY] = useState(0);
  const [, setIsMouseMoving] = useState(false);
  const mouseMoveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rulerRef = useRef<HTMLDivElement>(null);

  /**
   * Calculate ruler top position based on cursor position
   */
  const getRulerTop = useCallback((mouseY: number): number => {
    const halfHeight = height / 2;

    switch (position) {
      case 'above':
        return mouseY - height - offset;
      case 'below':
        return mouseY + offset;
      case 'center':
      default:
        return mouseY - halfHeight + offset;
    }
  }, [height, position, offset]);

  /**
   * Handle mouse movement
   */
  const handleMouseMove = useCallback((e: MouseEvent) => {
    setCursorY(e.clientY);
    setIsMouseMoving(true);

    // Hide ruler after mouse stops moving (for reduced distraction)
    if (mouseMoveTimeoutRef.current) {
      clearTimeout(mouseMoveTimeoutRef.current);
    }

    mouseMoveTimeoutRef.current = setTimeout(() => {
      setIsMouseMoving(false);
    }, 2000); // Hide after 2 seconds of no movement
  }, []);

  /**
   * Handle mouse enter (for hover-only mode)
   */
  const handleMouseEnter = useCallback(() => {
    if (showOnHoverOnly) {
      setIsActive(true);
    }
  }, [showOnHoverOnly]);

  /**
   * Handle mouse leave (for hover-only mode)
   */
  const handleMouseLeave = useCallback(() => {
    if (showOnHoverOnly) {
      setIsActive(false);
    }
  }, [showOnHoverOnly]);

  /**
   * Toggle ruler with keyboard shortcut (Ctrl/Cmd + R)
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + R to toggle ruler
      if ((e.ctrlKey || e.metaKey) && e.key === 'r' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setIsActive(prev => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  /**
   * Track mouse movement
   */
  useEffect(() => {
    if (!enabled || !isActive) {
      return;
    }

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseenter', handleMouseEnter);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseenter', handleMouseEnter);
      document.removeEventListener('mouseleave', handleMouseLeave);

      if (mouseMoveTimeoutRef.current) {
        clearTimeout(mouseMoveTimeoutRef.current);
      }
    };
  }, [enabled, isActive, handleMouseMove, handleMouseEnter, handleMouseLeave]);

  if (!enabled || !isActive) {
    return null;
  }

  const rulerTop = getRulerTop(cursorY);
  const rulerOpacity = opacity / 100;

  return (
    <>
      {/* Reading ruler overlay */}
      <div
        ref={rulerRef}
        className={clsx(
          'fixed left-0 right-0 pointer-events-none z-[9999]',
          // Respect reduceMotion - use instant positioning instead of transition
          !settings.reduceMotion && 'transition-transform duration-100 ease-out'
        )}
        style={{
          top: `${rulerTop}px`,
          height: `${height}px`,
          backgroundColor: color,
          opacity: rulerOpacity,
          transform: settings.reduceMotion ? 'none' : undefined,
        }}
        role="presentation"
        aria-hidden="true"
      />

      {/* Optional: Ruler position indicator for testing/debugging */}
      {import.meta.env.DEV && (
        <div
          className="fixed top-4 right-4 bg-black/80 text-white text-xs px-3 py-2 rounded-lg font-mono z-[10000] pointer-events-none"
          role="status"
          aria-live="off"
        >
          Ruler Y: {Math.round(rulerTop)}px
          <br />
          Cursor Y: {cursorY}px
          <br />
          Active: {isActive ? 'Yes' : 'No'}
        </div>
      )}

      {/* Screen reader announcement */}
      <div className="sr-only" role="status" aria-live="polite">
        {isActive ? 'Reading ruler enabled' : 'Reading ruler disabled'}
      </div>
    </>
  );
}

/**
 * Hook for managing reading ruler state
 *
 * @example
 * ```tsx
 * const { isEnabled, toggle, enable, disable } = useReadingRuler();
 * ```
 */
export function useReadingRuler() {
  const { settings, updateSetting } = useAccessibility();
  const [isEnabled, setIsEnabled] = useState(settings.readingGuide);

  useEffect(() => {
    setIsEnabled(settings.readingGuide);
  }, [settings.readingGuide]);

  const toggle = useCallback(() => {
    const newValue = !isEnabled;
    setIsEnabled(newValue);
    updateSetting('readingGuide', newValue);
  }, [isEnabled, updateSetting]);

  const enable = useCallback(() => {
    setIsEnabled(true);
    updateSetting('readingGuide', true);
  }, [updateSetting]);

  const disable = useCallback(() => {
    setIsEnabled(false);
    updateSetting('readingGuide', false);
  }, [updateSetting]);

  return {
    isEnabled,
    toggle,
    enable,
    disable,
  };
}

export default ReadingRuler;
