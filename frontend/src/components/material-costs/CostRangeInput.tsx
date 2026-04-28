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
      <label className="w-40 text-sm font-medium text-earth-700 dark:text-earth-300">{label}</label>
      <div className="flex items-center gap-2 flex-1">
        <span className="text-earth-600 dark:text-earth-300">$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={lowValue}
          onChange={(e) => onLowChange(e.target.value)}
          className="w-24 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-earth-900 dark:text-lsc-cream"
        />
        <span className="text-earth-600 dark:text-earth-300">to</span>
        <span className="text-earth-600 dark:text-earth-300">$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={highValue}
          onChange={(e) => onHighChange(e.target.value)}
          className="w-24 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-earth-900 dark:text-lsc-cream"
        />
      </div>
    </div>
  )
}
