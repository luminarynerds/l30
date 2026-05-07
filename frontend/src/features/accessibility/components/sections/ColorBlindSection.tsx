/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useRef, useCallback } from "react";
import { Eye } from "lucide-react";
import type { ColorBlindMode } from "../../index";

interface ColorBlindLabels {
  colorBlindMode: string;
  none: string;
  noneDesc: string;
  deuteranopia: string;
  deuteranopiaDesc: string;
  protanopia: string;
  protanopiaDesc: string;
  tritanopia: string;
  tritanopiaDesc: string;
  achromatopsia: string;
  achromatopsiaDesc: string;
}

interface ColorBlindSectionProps {
  colorBlindMode: ColorBlindMode;
  onColorBlindModeChange: (mode: ColorBlindMode) => void;
  labels: ColorBlindLabels;
}

/**
 * Color blind mode section
 * Provides filters for various types of color blindness
 * Supports WCAG 2.2 Level AA non-color dependent information
 * Implements radio group keyboard navigation (Up/Down, Home/End)
 */
export default function ColorBlindSection({
  colorBlindMode,
  onColorBlindModeChange,
  labels
}: ColorBlindSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const colorBlindOptions: Array<{ value: ColorBlindMode; label: string; description: string }> = [
    { value: "none", label: labels.none, description: labels.noneDesc },
    { value: "deuteranopia", label: labels.deuteranopia, description: labels.deuteranopiaDesc },
    { value: "protanopia", label: labels.protanopia, description: labels.protanopiaDesc },
    { value: "tritanopia", label: labels.tritanopia, description: labels.tritanopiaDesc },
    { value: "achromatopsia", label: labels.achromatopsia, description: labels.achromatopsiaDesc }
  ];

  const handleKeyDown = useCallback((e: React.KeyboardEvent, currentIndex: number) => {
    let newIndex: number | null = null;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : colorBlindOptions.length - 1;
        break;
      case 'ArrowDown':
        e.preventDefault();
        newIndex = currentIndex < colorBlindOptions.length - 1 ? currentIndex + 1 : 0;
        break;
      case 'Home':
        e.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        e.preventDefault();
        newIndex = colorBlindOptions.length - 1;
        break;
    }

    if (newIndex !== null) {
      const opt = colorBlindOptions[newIndex]; if (opt) onColorBlindModeChange(opt.value);
      const buttons = containerRef.current?.querySelectorAll('button');
      buttons?.[newIndex]?.focus();
    }
  }, [colorBlindOptions, onColorBlindModeChange]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Eye
          className="w-5 h-5 text-earth-600 dark:text-earth-700"
          aria-hidden="true"
        />
        <span id="colorblind-section-label" className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100">
          {labels.colorBlindMode}
        </span>
      </div>
      <div
        ref={containerRef}
        className="space-y-2"
        role="radiogroup"
        aria-labelledby="colorblind-section-label"
      >
        {colorBlindOptions.map(({ value, label: optionLabel, description }, index) => {
          const isSelected = colorBlindMode === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onColorBlindModeChange(value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`w-full text-left px-3 py-2 rounded-lg border-2 transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange/50 ${
                isSelected
                  ? "border-lsc-orange/50 bg-earth-50 dark:bg-earth-800/20"
                  : "border-lsc-border dark:border-dark-border hover:border-lsc-border"
              }`}
            >
              <div className="font-medium text-sm text-earth-900 dark:text-dark-text dark:text-earth-100">
                {optionLabel}
              </div>
              <div className="text-xs text-earth-600 dark:text-earth-700">
                {description}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
