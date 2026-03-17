export interface SettingsSectionProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
