/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export interface SettingsSectionProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
