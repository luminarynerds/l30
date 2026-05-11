/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Settings } from "lucide-react";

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
      className="bg-status-warning-500 hover:bg-status-warning-600 text-white rounded-full p-3 shadow-lg hover:shadow-lg transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-rose/50"
    >
      <Settings className="w-6 h-6" aria-hidden="true" />
    </button>
  );
}
