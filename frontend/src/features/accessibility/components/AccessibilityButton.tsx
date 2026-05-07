/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Accessibility } from "lucide-react";

interface AccessibilityButtonProps {
  onClick: () => void;
  ariaLabel: string;
}

/**
 * Floating accessibility settings button
 * Fixed position bottom-right corner
 * High visibility with gradient background and hover effects
 */
export default function AccessibilityButton({
  onClick,
  ariaLabel
}: AccessibilityButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full p-4 shadow-lg hover:shadow-lg transition-all transform hover:scale-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange/50"
    >
      <Accessibility className="w-6 h-6" aria-hidden="true" />
    </button>
  );
}
