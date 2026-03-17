import React from "react"
import { Loader2, X, Play } from "lucide-react"
import { BookDrop } from "@/api/book-drop-api"
import { SessionFormState } from "../hooks/useBookDropProcessing"
import { useTranslation } from '@/i18n'

interface SessionModalProps {
  form: SessionFormState
  isSaving: boolean
  bookDrops: BookDrop[]
  onFormChange: (form: SessionFormState) => void
  onSubmit: () => void
  onCancel: () => void
}

export const SessionModal: React.FC<SessionModalProps> = ({
  form,
  isSaving,
  bookDrops,
  onFormChange,
  onSubmit,
  onCancel,
}) => {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
        <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
            Start Check-in Session
          </h3>
          <button
            onClick={onCancel}
            className="p-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Branch Location <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.branch_location}
              onChange={(e) => onFormChange({ ...form, branch_location: e.target.value })}
              placeholder="e.g., Main Library"
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Book Drop (Optional)
            </label>
            <select
              value={form.book_drop_id || ""}
              onChange={(e) => onFormChange({ ...form, book_drop_id: e.target.value ? parseInt(e.target.value) : undefined })}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            >
              <option value="">{t('session.noBookDropManualCheck')}</option>
              {bookDrops.filter((d) => d.status === "active").map((drop) => (
                <option key={drop.id} value={drop.id}>
                  {drop.name} ({drop.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Workstation ID (Optional)
            </label>
            <input
              type="text"
              value={form.workstation_id}
              onChange={(e) => onFormChange({ ...form, workstation_id: e.target.value })}
              placeholder="e.g., CIRC-01"
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            />
          </div>

          {!form.book_drop_id && (
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Manual Backdate To (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.backdate_to}
                onChange={(e) => onFormChange({ ...form, backdate_to: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              />
            </div>
          )}
        </div>
        <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={isSaving || !form.branch_location.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors disabled:opacity-50"
          >
            {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            <Play className="w-4 h-4" />
            Start Session
          </button>
        </div>
      </div>
    </div>
  )
}
