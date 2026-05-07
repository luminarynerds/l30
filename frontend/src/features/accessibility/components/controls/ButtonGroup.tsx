/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useRef, useCallback } from "react";

interface ButtonGroupOption<T extends string> {
  value: T;
  label: string;
  ariaLabel?: string;
}

interface ButtonGroupProps<T extends string> {
  options: ButtonGroupOption<T>[];
  selected: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  layout?: 'horizontal' | 'vertical';
  columns?: 1 | 2 | 3 | 4 | 5;
}

// Static class mappings for Tailwind JIT compilation
// Tailwind cannot detect dynamic classes like `grid-cols-${n}`
const columnClasses = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
} as const;

/**
 * Reusable button group component for mutually exclusive options
 * Used for font size, line spacing, theme selection, etc.
 * Implements WCAG 2.2 radio group pattern with:
 * - Arrow key navigation (Left/Right for horizontal, Up/Down for vertical)
 * - Home/End to jump to first/last option
 * - Roving tabindex for proper focus management
 */
export default function ButtonGroup<T extends string>({
  options,
  selected,
  onChange,
  ariaLabel,
  layout = 'horizontal',
  columns = 3
}: ButtonGroupProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);

  const gridClasses = layout === 'horizontal'
    ? `grid ${columnClasses[columns]} gap-2`
    : 'grid grid-cols-1 gap-2';

  const handleKeyDown = useCallback((e: React.KeyboardEvent, currentIndex: number) => {
    const isHorizontal = layout === 'horizontal';
    const prevKey = isHorizontal ? 'ArrowLeft' : 'ArrowUp';
    const nextKey = isHorizontal ? 'ArrowRight' : 'ArrowDown';

    let newIndex: number | null = null;

    switch (e.key) {
      case prevKey:
        e.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
        break;
      case nextKey:
        e.preventDefault();
        newIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
        break;
      case 'Home':
        e.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        e.preventDefault();
        newIndex = options.length - 1;
        break;
    }

    if (newIndex !== null) {
      const option = options[newIndex]; if (option) onChange(option.value);
      // Focus the new button after state update
      const buttons = containerRef.current?.querySelectorAll('button');
      buttons?.[newIndex]?.focus();
    }
  }, [layout, options, onChange]);

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={ariaLabel}
      className={gridClasses}
    >
      {options.map(({ value, label, ariaLabel: optionAriaLabel }, index) => {
        const isSelected = selected === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={`${optionAriaLabel || label}${isSelected ? ' (current)' : ''}`}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            title={label}
            className={`px-2 sm:px-3 py-2 rounded-lg border-2 text-sm font-medium transition-all relative focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange/50 truncate ${
              isSelected
                ? 'border-lsc-orange/50 bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light'
                : 'border-lsc-border dark:border-dark-border text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-border'
            }`}
          >
            {label}
            {isSelected && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-lsc-orange rounded-full flex items-center justify-center shadow-sm" aria-hidden="true">
                <span className="text-white text-xs leading-none">✓</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
