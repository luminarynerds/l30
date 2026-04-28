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
