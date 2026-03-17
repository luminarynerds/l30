import React, { useState } from 'react'
import { usePatronAccount } from './usePatronAccount'

interface AddFundsModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

const PRESET_AMOUNTS = [5, 10, 20, 50]
const PAYMENT_METHODS = [
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'online', label: 'Online Payment' },
]

export function AddFundsModal({ isOpen, onClose, onSuccess }: AddFundsModalProps) {
  const { addFunds } = usePatronAccount()
  const [amount, setAmount] = useState<number>(10)
  const [customAmount, setCustomAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('credit_card')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const finalAmount = customAmount ? parseFloat(customAmount) : amount
    if (finalAmount <= 0 || finalAmount > 500) {
      setError('Amount must be between $0.01 and $500.00')
      setSubmitting(false)
      return
    }

    try {
      await addFunds(finalAmount, paymentMethod)
      onSuccess?.()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to add funds')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-earth-800 rounded-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-xl font-bold mb-4 text-earth-900 dark:text-earth-50">Add Funds</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Select Amount</label>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => { setAmount(preset); setCustomAmount('') }}
                  className={`p-2 border border-earth-200 dark:border-earth-700 rounded text-center ${
                    amount === preset && !customAmount ? 'bg-brand-accent text-white' : 'hover:bg-earth-50 dark:hover:bg-earth-700 text-earth-700 dark:text-earth-200'
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
            <div className="mt-2">
              <input
                type="number"
                placeholder="Custom amount"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                min="0.01"
                max="500"
                step="0.01"
                className="w-full p-2 border border-earth-200 dark:border-earth-700 rounded bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full p-2 border border-earth-200 dark:border-earth-700 rounded bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.value} value={pm.value}>{pm.label}</option>
              ))}
            </select>
          </div>

          {error && <div className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</div>}

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-earth-200 dark:border-earth-700 rounded hover:bg-earth-50 dark:hover:bg-earth-700 text-earth-700 dark:text-earth-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-brand-accent text-white rounded hover:bg-brand-accent/90 disabled:opacity-50"
            >
              {submitting ? 'Processing...' : `Add $${customAmount || amount}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
