import { useState } from 'react'
import {
  ScanBarcode, Loader2, BookOpen, MapPin, Book, Clock,
  CheckCircle, XCircle, AlertCircle,
} from 'lucide-react'
import {
  lookupItemByBarcode,
  selfCheckoutItem,
  Checkout,
  SelfCheckoutItem,
} from '../../api/api'
import { formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

interface SelfCheckoutTabProps {
  token: string
  onCheckoutComplete: () => void
}

export default function SelfCheckoutTab({ token, onCheckoutComplete }: SelfCheckoutTabProps) {
  const { t } = useTranslation()
  const [barcodeInput, setBarcodeInput] = useState('')
  const [scannedItem, setScannedItem] = useState<SelfCheckoutItem | null>(null)
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [recentSelfCheckouts, setRecentSelfCheckouts] = useState<Checkout[]>([])

  return (
    <div>
      <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-6">Self-Checkout</h2>
      <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
        Scan or enter an item barcode to check it out to your account.
      </p>

      {/* Barcode Input Section */}
      <div className="bg-cream dark:bg-earth-800 rounded-xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <ScanBarcode className="w-6 h-6 text-brand-accent" />
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-lg">Scan Item</h3>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (!barcodeInput.trim()) return
            setIsLookingUp(true)
            setLookupError(null)
            setScannedItem(null)
            try {
              const item = await lookupItemByBarcode(barcodeInput.trim())
              setScannedItem(item)
            } catch (_err) {
              setLookupError(_err instanceof Error ? _err.message : 'Item not found')
            } finally {
              setIsLookingUp(false)
            }
          }}
          className="flex gap-3"
        >
          <input
            type="text"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            placeholder={t('selfCheckoutTab.enterOrScanItemBarcode')}
            className="flex-1 px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent font-mono text-lg"
            autoFocus
          />
          <button
            type="submit"
            disabled={isLookingUp || !barcodeInput.trim()}
            className="px-6 py-3 bg-brand-accent text-white rounded-xl font-medium hover:bg-brand-accent/90 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isLookingUp ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <>
                <ScanBarcode className="w-5 h-5" />
                Look Up
              </>
            )}
          </button>
        </form>
        {lookupError && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-800 dark:text-red-200">{lookupError}</p>
              <p className="text-sm text-red-600 dark:text-red-300 mt-1">
                Please check the barcode and try again, or ask a staff member for help.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Scanned Item Preview */}
      {scannedItem && (
        <div className="bg-white dark:bg-earth-700 border-2 border-brand-accent/30 rounded-xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-20 bg-cream dark:bg-brand-surface rounded-lg flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-8 h-8 text-brand-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-xl">{scannedItem.title}</h3>
              {scannedItem.author && (
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">by {scannedItem.author}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 mt-3">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream dark:bg-brand-dark text-brand-dark/70 dark:text-brand-cream/80 rounded-full text-sm">
                  <Book className="w-4 h-4" />
                  {scannedItem.item_type}
                </span>
                {scannedItem.location && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream dark:bg-brand-dark text-brand-dark/70 dark:text-brand-cream/80 rounded-full text-sm">
                    <MapPin className="w-4 h-4" />
                    {scannedItem.location}
                  </span>
                )}
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                  scannedItem.status === 'available'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                    : scannedItem.status === 'checked_out'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                    : scannedItem.status === 'on_hold'
                    ? 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light'
                    : 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300'
                }`}>
                  {scannedItem.status === 'available' && <CheckCircle className="w-4 h-4" />}
                  {scannedItem.status === 'checked_out' && <Clock className="w-4 h-4" />}
                  {scannedItem.status === 'on_hold' && <AlertCircle className="w-4 h-4" />}
                  {scannedItem.status.replace('_', ' ')}
                </span>
              </div>
              {scannedItem.isbn && (
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-2">ISBN: {scannedItem.isbn}</p>
              )}
            </div>
          </div>

          {/* Checkout Actions */}
          <div className="mt-6 pt-6 border-t border-brand-border dark:border-earth-500">
            {scannedItem.status === 'available' ? (
              <div className="flex items-center justify-between">
                <p className="text-green-700 dark:text-green-300 font-medium">
                  This item is available for checkout.
                </p>
                <button
                  onClick={async () => {
                    if (!token) return
                    setIsCheckingOut(true)
                    try {
                      const result = await selfCheckoutItem(token, scannedItem.id)
                      toast.success(`Successfully checked out: ${scannedItem.title}`)
                      setRecentSelfCheckouts(prev => [result, ...prev.slice(0, 4)])
                      setScannedItem(null)
                      setBarcodeInput('')
                      onCheckoutComplete()
                    } catch (_err) {
                      toast.error(_err instanceof Error ? _err.message : 'Checkout failed')
                    } finally {
                      setIsCheckingOut(false)
                    }
                  }}
                  disabled={isCheckingOut}
                  className="px-6 py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isCheckingOut ? (
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  ) : (
                    <CheckCircle className="w-5 h-5" />
                  )}
                  Confirm Checkout
                </button>
              </div>
            ) : scannedItem.status === 'checked_out' ? (
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
                <p className="text-amber-800 dark:text-amber-200 font-medium">
                  This item is currently checked out.
                </p>
                <p className="text-amber-700 dark:text-amber-300 text-sm mt-1">
                  You can place a hold on this item from the catalog page, or check back later.
                </p>
              </div>
            ) : scannedItem.status === 'on_hold' ? (
              <div className="p-4 bg-earth-50 dark:bg-earth-800/20 rounded-xl">
                <p className="text-earth-800 dark:text-brand-accent-light/80 font-medium">
                  This item is on hold for another patron.
                </p>
                <p className="text-brand-accent dark:text-brand-accent-light text-sm mt-1">
                  Please return this item to the circulation desk so the hold can be fulfilled.
                </p>
              </div>
            ) : (
              <div className="p-4 bg-earth-50 dark:bg-earth-800 rounded-xl">
                <p className="text-earth-800 dark:text-earth-200 font-medium">
                  This item is not available for checkout.
                </p>
                <p className="text-earth-700 dark:text-earth-300 text-sm mt-1">
                  Current status: {scannedItem.status.replace('_', ' ')}. Please ask a staff member for assistance.
                </p>
              </div>
            )}
          </div>

          {/* Cancel Button */}
          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setScannedItem(null)
                setBarcodeInput('')
              }}
              className="text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream text-sm"
            >
              Cancel and scan a different item
            </button>
          </div>
        </div>
      )}

      {/* Recent Self-Checkouts */}
      {recentSelfCheckouts.length > 0 && (
        <div className="mt-8">
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-lg mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Just Checked Out
          </h3>
          <div className="space-y-3">
            {recentSelfCheckouts.map((checkout) => (
              <div key={checkout.id} className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-green-900 dark:text-green-100">{checkout.item_title}</p>
                    {checkout.item_author && (
                      <p className="text-sm text-green-700 dark:text-green-300">by {checkout.item_author}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-green-700 dark:text-green-300">
                      Due: {formatDate(checkout.due_date)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="mt-8 p-4 bg-cream dark:bg-earth-800 rounded-xl">
        <h4 className="font-medium text-brand-dark dark:text-brand-cream mb-2">Need Help?</h4>
        <ul className="text-sm text-brand-dark/70 dark:text-brand-cream/80 space-y-1">
          <li>- The barcode is usually found on the back of the item or inside the front cover</li>
          <li>- Make sure the barcode scanner is connected and working</li>
          <li>- If you encounter any issues, please visit the circulation desk for assistance</li>
        </ul>
      </div>
    </div>
  )
}
