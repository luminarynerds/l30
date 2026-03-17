import { X, Printer } from "lucide-react"

interface LibraryCardPrintModalProps {
  isOpen: boolean
  onClose: () => void
  patronName: string
}

export function LibraryCardPrintModal({ isOpen, onClose, patronName }: LibraryCardPrintModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 max-w-2xl w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">Print Library Card</h2>
          <button onClick={onClose} className="text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="text-center py-8">
          <Printer className="w-12 h-12 mx-auto mb-3 text-brand-accent" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">Library card for {patronName}</p>
          <button className="mt-4 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90">
            Print Card
          </button>
        </div>
      </div>
    </div>
  )
}
