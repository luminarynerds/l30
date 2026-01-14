import { Palette } from "lucide-react";
import ButtonGroup from "../controls/ButtonGroup";
import type { Theme } from "../../index";

interface ThemeSectionProps {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  labels: {
    theme: string;
    light: string;
    dark: string;
  };
}

/**
 * Theme selection section
 * Provides light/dark mode options
 * Supports WCAG 2.2 Level AAA contrast requirements
 */
export default function ThemeSection({
  theme,
  onThemeChange,
  labels
}: ThemeSectionProps) {
  const themeOptions = [
    { value: 'light' as Theme, label: labels.light },
    { value: 'dark' as Theme, label: labels.dark }
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Palette
          className="w-5 h-5 text-gray-600 dark:text-gray-700"
          aria-hidden="true"
        />
        <label htmlFor="labelstheme" className="font-semibold text-gray-900 dark:text-dark-text dark:text-gray-100">
          {labels.theme}
        </label>
      </div>
      <ButtonGroup
        options={themeOptions}
        selected={theme}
        onChange={onThemeChange}
        ariaLabel={labels.theme}
        columns={2}
      />
    </div>
  );
}
