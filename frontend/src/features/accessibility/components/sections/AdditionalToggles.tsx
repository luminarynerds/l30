/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import ToggleSwitch from "../controls/ToggleSwitch";

interface AdditionalTogglesProps {
  highContrast: boolean;
  reduceMotion: boolean;
  readingGuide: boolean;
  focusMode: boolean;
  dyslexiaFont: boolean;
  onHighContrastChange: (enabled: boolean) => void;
  onReduceMotionChange: (enabled: boolean) => void;
  onReadingGuideChange: (enabled: boolean) => void;
  onFocusModeChange: (enabled: boolean) => void;
  onDyslexiaFontChange: (enabled: boolean) => void;
  labels: {
    highContrast: string;
    reduceMotion: string;
    readingGuide: string;
    focusMode: string;
    dyslexiaFont: string;
    dyslexiaFontDesc: string;
  };
}

/**
 * Additional accessibility toggles section
 * Groups miscellaneous accessibility features
 * Includes high contrast, reduce motion, reading guide, focus mode, and dyslexia font
 */
export default function AdditionalToggles({
  highContrast,
  reduceMotion,
  readingGuide,
  focusMode,
  dyslexiaFont,
  onHighContrastChange,
  onReduceMotionChange,
  onReadingGuideChange,
  onFocusModeChange,
  onDyslexiaFontChange,
  labels
}: AdditionalTogglesProps) {
  const toggles = [
    {
      id: "high-contrast-toggle",
      label: labels.highContrast,
      checked: highContrast,
      onChange: onHighContrastChange,
      description: "Increases color contrast for better readability"
    },
    {
      id: "reduce-motion-toggle",
      label: labels.reduceMotion,
      checked: reduceMotion,
      onChange: onReduceMotionChange,
      description: "Minimizes animations and transitions"
    },
    {
      id: "reading-guide-toggle",
      label: labels.readingGuide,
      checked: readingGuide,
      onChange: onReadingGuideChange,
      description: "Highlights the line you are reading"
    },
    {
      id: "focus-mode-toggle",
      label: labels.focusMode,
      checked: focusMode,
      onChange: onFocusModeChange,
      description: "Dims surrounding content to reduce distractions"
    },
    {
      id: "dyslexia-font-toggle",
      label: labels.dyslexiaFont,
      checked: dyslexiaFont,
      onChange: onDyslexiaFontChange,
      description: labels.dyslexiaFontDesc
    }
  ];

  return (
    <div className="space-y-3">
      {toggles.map(({ id, label, checked, onChange, description }) => (
        <div key={id}>
          <div className="flex items-center justify-between">
            <label
              htmlFor={id}
              className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70"
            >
              {label}
            </label>
            <ToggleSwitch
              id={id}
              checked={checked}
              onChange={onChange}
              ariaLabel={label}
              size="sm"
            />
          </div>
          {description && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {description}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
