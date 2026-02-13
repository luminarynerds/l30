import { X } from "lucide-react"

interface PatronMergeDialogsProps {
  showDuplicatesModal: boolean
  onClose: () => void
}

export function PatronMergeDialogs({ showDuplicatesModal, onClose }: PatronMergeDialogsProps) {
  if (!showDuplicatesModal) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-2xl w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Merge Patrons</h2>
          <button onClick={onClose} className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Patron merge functionality coming soon</p>
      </div>
    </div>
  )
}
