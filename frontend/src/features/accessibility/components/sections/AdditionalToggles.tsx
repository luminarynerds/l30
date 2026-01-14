import ToggleSwitch from "../controls/ToggleSwitch";

interface AdditionalTogglesProps {
  highContrast: boolean;
  reduceMotion: boolean;
  readingGuide: boolean;
  focusMode: boolean;
  onHighContrastChange: (enabled: boolean) => void;
  onReduceMotionChange: (enabled: boolean) => void;
  onReadingGuideChange: (enabled: boolean) => void;
  onFocusModeChange: (enabled: boolean) => void;
  labels: {
    highContrast: string;
    reduceMotion: string;
    readingGuide: string;
    focusMode: string;
  };
}

/**
 * Additional accessibility toggles section
 * Groups miscellaneous accessibility features
 * Includes high contrast, reduce motion, reading guide, and focus mode
 */
export default function AdditionalToggles({
  highContrast,
  reduceMotion,
  readingGuide,
  focusMode,
  onHighContrastChange,
  onReduceMotionChange,
  onReadingGuideChange,
  onFocusModeChange,
  labels
}: AdditionalTogglesProps) {
  const toggles = [
    {
      id: "high-contrast-toggle",
      label: labels.highContrast,
      checked: highContrast,
      onChange: onHighContrastChange
    },
    {
      id: "reduce-motion-toggle",
      label: labels.reduceMotion,
      checked: reduceMotion,
      onChange: onReduceMotionChange
    },
    {
      id: "reading-guide-toggle",
      label: labels.readingGuide,
      checked: readingGuide,
      onChange: onReadingGuideChange
    },
    {
      id: "focus-mode-toggle",
      label: labels.focusMode,
      checked: focusMode,
      onChange: onFocusModeChange
    }
  ];

  return (
    <div className="space-y-3">
      {toggles.map(({ id, label, checked, onChange }) => (
        <div key={id} className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="text-sm font-medium text-gray-700 dark:text-gray-600"
          >
            {label}
          </label>
          <ToggleSwitch
            id={id}
            checked={checked}
            onChange={onChange}
            ariaLabel={label}
            size="sm"
          />
        </div>
      ))}
    </div>
  );
}
