/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface CostRangeInputProps {
  label: string
  lowValue: string
  highValue: string
  onLowChange: (value: string) => void
  onHighChange: (value: string) => void
}

export function CostRangeInput({
  label,
  lowValue,
  highValue,
  onLowChange,
  onHighChange,
}: CostRangeInputProps): React.ReactElement {
  return (
    <div className="flex items-center gap-4">
      <label className="w-40 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">{label}</label>
      <div className="flex items-center gap-2 flex-1">
        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={lowValue}
          onChange={(e) => onLowChange(e.target.value)}
          className="w-24 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
        />
        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">to</span>
        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={highValue}
          onChange={(e) => onHighChange(e.target.value)}
          className="w-24 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
        />
      </div>
    </div>
  )
}
