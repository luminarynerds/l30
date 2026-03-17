import React from "react"
import { Loader2, Check } from "lucide-react"
import { ITEM_STATUSES } from "./constants"

interface BulkActionModalProps {
  modal: {
    type: 'status' | 'location'
    ids: number[]
  }
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onCancel: () => void
  isUpdating: boolean
}

const BulkActionModal: React.FC<BulkActionModalProps> = ({
  modal,
  value,
  onChange,
  onSubmit,
  onCancel,
  isUpdating,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
        <h2 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          {modal.type === 'status' ? 'Change Status' : 'Change Location'}
        </h2>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4">
          Updating {modal.ids.length} selected item{modal.ids.length !== 1 ? 's' : ''}
        </p>

        {modal.type === 'status' ? (
          <div>
            <label htmlFor="bulk-status" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              New Status
            </label>
            <select
              id="bulk-status"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              autoFocus
            >
              <option value="">Select a status...</option>
              {ITEM_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label htmlFor="bulk-location" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              New Location
            </label>
            <input
              id="bulk-location"
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="e.g., Main Library, Children's Section"
              className="w-full px-4 py-2.5 rounded-lg border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              maxLength={100}
              autoFocus
            />
          </div>
        )}

        <div className="flex gap-3 justify-end mt-6">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={!value.trim() || isUpdating}
            className="px-4 py-2 rounded-xl bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-50 text-white font-medium flex items-center gap-2 transition-colors"
          >
            {isUpdating ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Check className="w-4 h-4" />}
            Apply
          </button>
        </div>
      </div>
    </div>
  )
}

export default BulkActionModal
