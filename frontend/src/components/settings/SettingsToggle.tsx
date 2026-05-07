/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface SettingsToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

export function SettingsToggle({
  label,
  description,
  checked,
  onChange,
  className = '',
}: SettingsToggleProps) {
  return (
    <label className={`flex items-start gap-3 cursor-pointer ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 rounded mt-1 flex-shrink-0 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
      />
      <div className="flex-1">
        <span className="text-lsc-dark dark:text-lsc-cream block">
          {label}
        </span>
        {description && (
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 block mt-1">
            {description}
          </span>
        )}
      </div>
    </label>
  );
}
