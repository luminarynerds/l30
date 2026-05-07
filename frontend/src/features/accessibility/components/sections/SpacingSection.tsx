/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { BookText } from "lucide-react";
import ButtonGroup from "../controls/ButtonGroup";
import type { LineSpacing } from "../../index";

interface SpacingSectionProps {
  lineSpacing: LineSpacing;
  onLineSpacingChange: (spacing: LineSpacing) => void;
  labels: {
    lineSpacing: string;
    normal: string;
    relaxed: string;
    loose: string;
  };
}

/**
 * Line spacing section
 * Allows users to increase line height for improved readability
 * Supports WCAG 2.2 visual presentation requirements
 */
export default function SpacingSection({
  lineSpacing,
  onLineSpacingChange,
  labels
}: SpacingSectionProps) {
  const spacingOptions = [
    { value: 'normal' as LineSpacing, label: labels.normal },
    { value: 'relaxed' as LineSpacing, label: labels.relaxed },
    { value: 'loose' as LineSpacing, label: labels.loose }
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <BookText
          className="w-5 h-5 text-earth-600 dark:text-earth-700"
          aria-hidden="true"
        />
        <label htmlFor="labelslinespacing" className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100">
          {labels.lineSpacing}
        </label>
      </div>
      <ButtonGroup
        options={spacingOptions}
        selected={lineSpacing}
        onChange={onLineSpacingChange}
        ariaLabel={labels.lineSpacing}
        columns={3}
      />
    </div>
  );
}
