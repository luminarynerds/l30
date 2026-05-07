/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id: string;
  ariaLabel: string;
  size?: 'sm' | 'md';
}

/**
 * Reusable accessible toggle switch component
 * Implements WCAG 2.2 switch pattern with proper ARIA attributes
 */
export default function ToggleSwitch({
  checked,
  onChange,
  id,
  ariaLabel,
  size = 'md'
}: ToggleSwitchProps) {
  const sizeClasses = {
    sm: {
      container: 'w-10 h-5',
      knob: 'w-4 h-4 top-0.5 left-0.5',
      translate: 'translate-x-5'
    },
    md: {
      container: 'w-12 h-6',
      knob: 'w-5 h-5 top-0.5 left-0.5',
      translate: 'translate-x-6'
    }
  };

  const classes = sizeClasses[size];

  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative ${classes.container} rounded-full transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange/50 ${
        checked ? 'bg-lsc-orange' : 'bg-earth-300 dark:bg-earth-600'
      }`}
    >
      <span
        className={`absolute ${classes.knob} bg-lsc-white dark:bg-dark-bg rounded-full shadow-sm transition-transform ${
          checked ? classes.translate : 'translate-x-0'
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
