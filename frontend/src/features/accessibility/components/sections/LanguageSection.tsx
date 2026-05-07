/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useRef, useCallback } from "react";
import { Globe } from "lucide-react";
import { languages, type Language } from "../../../../i18n/translations";

interface LanguageSectionProps {
  currentLanguage: Language;
  onLanguageChange: (language: Language) => void;
  label: string;
}

const languageKeys = Object.keys(languages) as Language[];

/**
 * Language selection section
 * Displays grid of language buttons with flags
 * Implements WCAG 2.2 radiogroup pattern with:
 * - Arrow key navigation (Up/Down, Left/Right)
 * - Home/End to jump to first/last option
 * - Roving tabindex for proper focus management
 */
export default function LanguageSection({
  currentLanguage,
  onLanguageChange,
  label
}: LanguageSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useCallback((e: React.KeyboardEvent, currentIndex: number) => {
    let newIndex: number | null = null;
    const totalLanguages = languageKeys.length;

    switch (e.key) {
      case 'ArrowUp':
      case 'ArrowLeft':
        e.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : totalLanguages - 1;
        break;
      case 'ArrowDown':
      case 'ArrowRight':
        e.preventDefault();
        newIndex = currentIndex < totalLanguages - 1 ? currentIndex + 1 : 0;
        break;
      case 'Home':
        e.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        e.preventDefault();
        newIndex = totalLanguages - 1;
        break;
    }

    if (newIndex !== null) {
      onLanguageChange(languageKeys[newIndex]!);
      const buttons = containerRef.current?.querySelectorAll('button');
      buttons?.[newIndex]?.focus();
    }
  }, [onLanguageChange]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Globe
          className="w-5 h-5 text-earth-600 dark:text-earth-700"
          aria-hidden="true"
        />
        <span id="language-section-label" className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100">
          {label}
        </span>
      </div>
      <div
        ref={containerRef}
        role="radiogroup"
        aria-labelledby="language-section-label"
        className="grid grid-cols-1 sm:grid-cols-2 gap-2"
      >
        {languageKeys.map((lang, index) => {
          const isSelected = currentLanguage === lang;
          const { flag, nativeName } = languages[lang];
          return (
            <button
              key={lang}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`Select ${nativeName} language`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onLanguageChange(lang)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange/50 ${
                isSelected
                  ? 'border-lsc-orange/50 bg-earth-50 dark:bg-earth-800/20'
                  : 'border-lsc-border dark:border-dark-border hover:border-lsc-border'
              }`}
            >
              <span className="text-xl" aria-hidden="true">
                {flag}
              </span>
              <span className="text-sm font-medium text-earth-900 dark:text-dark-text dark:text-earth-100">
                {nativeName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
