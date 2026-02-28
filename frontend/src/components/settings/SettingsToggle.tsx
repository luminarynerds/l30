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
        className="w-5 h-5 rounded mt-1 flex-shrink-0"
      />
      <div className="flex-1">
        <span className="text-earth-700 dark:text-earth-300 block">
          {label}
        </span>
        {description && (
          <span className="text-sm text-earth-600 dark:text-earth-300 block mt-1">
            {description}
          </span>
        )}
      </div>
    </label>
  );
}
