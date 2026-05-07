/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Type } from "lucide-react";
import ToggleSwitch from "../controls/ToggleSwitch";
import ButtonGroup from "../controls/ButtonGroup";
import type { FontSize } from "../../index";

interface FontSectionProps {
  dyslexiaFont: boolean;
  fontSize: FontSize;
  onDyslexiaFontChange: (enabled: boolean) => void;
  onFontSizeChange: (size: FontSize) => void;
  labels: {
    dyslexiaFont: string;
    dyslexiaFontDesc: string;
    fontSize: string;
    normal: string;
    large: string;
    xlarge: string;
  };
}

/**
 * Font customization section
 * Includes dyslexia-friendly font toggle and font size selection
 * Supports WCAG 2.2 Level AA text scaling requirements
 */
export default function FontSection({
  dyslexiaFont,
  fontSize,
  onDyslexiaFontChange,
  onFontSizeChange,
  labels
}: FontSectionProps) {
  const fontSizeOptions = [
    { value: 'normal' as FontSize, label: 'A', ariaLabel: labels.normal },
    { value: 'large' as FontSize, label: 'A+', ariaLabel: labels.large },
    { value: 'xlarge' as FontSize, label: 'A++', ariaLabel: labels.xlarge }
  ];

  return (
    <div className="space-y-6">
      {/* Dyslexia Font Toggle */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type
              className="w-5 h-5 text-earth-600 dark:text-earth-700"
              aria-hidden="true"
            />
            <label
              htmlFor="dyslexia-toggle"
              className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100"
            >
              {labels.dyslexiaFont}
            </label>
          </div>
          <ToggleSwitch
            id="dyslexia-toggle"
            checked={dyslexiaFont}
            onChange={onDyslexiaFontChange}
            ariaLabel={labels.dyslexiaFont}
          />
        </div>
        <p className="text-xs text-earth-600 dark:text-earth-700 mt-1 ml-7">
          {labels.dyslexiaFontDesc}
        </p>
      </div>

      {/* Font Size Selection */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Type
            className="w-5 h-5 text-earth-600 dark:text-earth-700"
            aria-hidden="true"
          />
          <span id="font-size-section-label" className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100">
            {labels.fontSize}
          </span>
        </div>
        <ButtonGroup
          options={fontSizeOptions}
          selected={fontSize}
          onChange={onFontSizeChange}
          ariaLabel={labels.fontSize}
          columns={3}
        />
      </div>
    </div>
  );
}
