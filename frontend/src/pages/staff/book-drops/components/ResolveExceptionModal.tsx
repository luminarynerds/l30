import React, { useState } from "react"
import { Loader2, X, CheckCircle } from "lucide-react"
import { CheckInException, getExceptionTypeLabel } from "@/api/book-drop-api"
import { useTranslation } from '@/i18n'

interface ResolveExceptionModalProps {
  exception: CheckInException
  isSaving: boolean
  onSubmit: (action: string) => void
  onCancel: () => void
}

export const ResolveExceptionModal: React.FC<ResolveExceptionModalProps> = ({
  exception,
  isSaving,
  onSubmit,
  onCancel,
}) => {
  const { t } = useTranslation()
  const [resolveAction, setResolveAction] = useState("")

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
        <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
            Resolve Exception
          </h3>
          <button
            onClick={onCancel}
            className="p-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
            <p className="font-medium text-red-700 dark:text-red-400">
              {getExceptionTypeLabel(exception.exception_type)}
            </p>
            <p className="text-sm text-red-600 dark:text-red-300">
              Barcode: {exception.barcode}
            </p>
            <p className="text-sm text-red-600/80 dark:text-red-300/80 mt-1">
              {exception.message}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Action Taken <span className="text-red-500">*</span>
            </label>
            <textarea
              value={resolveAction}
              onChange={(e) => setResolveAction(e.target.value)}
              placeholder={t('resolveException.describeHowThisExceptionWas')}
              rows={3}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
            />
          </div>
        </div>
        <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSubmit(resolveAction)}
            disabled={isSaving || !resolveAction.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors disabled:opacity-50"
          >
            {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            <CheckCircle className="w-4 h-4" />
            Resolve
          </button>
        </div>
      </div>
    </div>
  )
}
