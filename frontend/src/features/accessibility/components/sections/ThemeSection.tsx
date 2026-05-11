/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Palette } from "lucide-react";
import ButtonGroup from "../controls/ButtonGroup";
import type { Theme, AutoThemeSchedule } from "../../index";

interface ThemeSectionProps {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  autoThemeSchedule: AutoThemeSchedule;
  autoThemeDarkStart: number;
  autoThemeLightStart: number;
  onAutoThemeScheduleChange: (schedule: AutoThemeSchedule) => void;
  onAutoThemeDarkStartChange: (hour: number) => void;
  onAutoThemeLightStartChange: (hour: number) => void;
  labels: {
    theme: string;
    light: string;
    dark: string;
  };
}

/**
 * Theme selection section
 * Provides light/dark mode options and time-based auto switching
 * Supports WCAG 2.2 Level AAA contrast requirements
 */
export default function ThemeSection({
  theme,
  onThemeChange,
  autoThemeSchedule,
  autoThemeDarkStart,
  autoThemeLightStart,
  onAutoThemeScheduleChange,
  onAutoThemeDarkStartChange,
  onAutoThemeLightStartChange,
  labels
}: ThemeSectionProps) {
  const themeOptions = [
    { value: 'light' as Theme, label: labels.light },
    { value: 'dark' as Theme, label: labels.dark }
  ];

  const showScheduleOptions = theme === 'system' || theme === 'dark';

  const clampHour = (v: number) => Math.max(0, Math.min(23, isNaN(v) ? 0 : v));

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Palette
          className="w-5 h-5 text-earth-600 dark:text-earth-700"
          aria-hidden="true"
        />
        <span id="theme-section-label" className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100">
          {labels.theme}
        </span>
      </div>
      <ButtonGroup
        options={themeOptions}
        selected={theme}
        onChange={onThemeChange}
        ariaLabel={labels.theme}
        columns={2}
      />

      {showScheduleOptions && (
        <fieldset className="mt-3 space-y-2">
          <legend className="text-sm font-medium text-earth-700 dark:text-earth-300">
            Auto schedule
          </legend>
          <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Auto theme schedule">
            {([
              { value: 'system', label: 'Follow device' },
              { value: 'solar', label: 'Solar schedule' },
              { value: 'custom', label: 'Custom times' },
            ] as const).map(({ value, label }) => (
              <label
                key={value}
                className="flex items-center gap-1.5 text-sm text-earth-800 dark:text-earth-200 cursor-pointer"
              >
                <input
                  type="radio"
                  name="autoThemeSchedule"
                  value={value}
                  checked={autoThemeSchedule === value}
                  onChange={() => onAutoThemeScheduleChange(value as AutoThemeSchedule)}
                  className="accent-earth-600"
                />
                {label}
              </label>
            ))}
          </div>

          {autoThemeSchedule === 'solar' && (
            <p className="text-xs text-earth-500 dark:text-earth-400">
              Dark after 7 pm, light after 7 am
            </p>
          )}

          {autoThemeSchedule === 'custom' && (
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-1.5 text-earth-800 dark:text-earth-200">
                Dark at
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={autoThemeDarkStart}
                  onChange={(e) => onAutoThemeDarkStartChange(clampHour(parseInt(e.target.value, 10)))}
                  className="w-14 rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-800 px-2 py-0.5 text-center"
                  aria-label="Dark theme start hour"
                />
                :00
              </label>
              <label className="flex items-center gap-1.5 text-earth-800 dark:text-earth-200">
                Light at
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={autoThemeLightStart}
                  onChange={(e) => onAutoThemeLightStartChange(clampHour(parseInt(e.target.value, 10)))}
                  className="w-14 rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-800 px-2 py-0.5 text-center"
                  aria-label="Light theme start hour"
                />
                :00
              </label>
            </div>
          )}
        </fieldset>
      )}
    </div>
  );
}
