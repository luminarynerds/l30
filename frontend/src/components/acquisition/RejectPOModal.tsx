import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Modal } from '../ui/Modal'

interface RejectPOModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (notes: string) => void
  poNumber: string
}

export default function RejectPOModal({
  isOpen,
  onClose,
  onConfirm,
  poNumber
}: RejectPOModalProps) {
  const [notes, setNotes] = useState('')

  const handleConfirm = () => {
    if (!notes.trim()) {
      return
    }
    onConfirm(notes)
    setNotes('')
  }

  const handleClose = () => {
    setNotes('')
    onClose()
  }

  const footerContent = (
    <>
      <button
        onClick={handleClose}
        className="px-6 py-2 bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-brown dark:hover:bg-lsc-cream0 text-lsc-dark dark:text-lsc-cream rounded-2xl font-medium transition-colors"
      >
        Cancel
      </button>
      <button
        onClick={handleConfirm}
        disabled={!notes.trim()}
        className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        Reject Purchase Order
      </button>
    </>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Reject Purchase Order"
      size="md"
      footer={footerContent}
    >
      {/* PO identifier and warning */}
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-full">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
        </div>
        <p className="text-sm font-medium text-red-700 dark:text-red-300">
          {poNumber}
        </p>
      </div>

      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
        Rejection Notes *
      </label>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Please provide a reason for rejecting this purchase order..."
        rows={4}
        className="w-full px-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-red-500"
        autoFocus
      />
      <p className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
        The staff member will receive an email with these rejection notes.
      </p>
    </Modal>
  )
}
