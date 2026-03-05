/**
 * Digital Content Section
 * Displays user's OverDrive/Libby ebook and audiobook checkouts and holds
 */
import React, { useState, useEffect } from 'react'
import {
  RefreshCw,
  Loader2,
  Book,
  Headphones,
  Clock,
  Calendar,
  Download,
  X,
  ExternalLink,
  Smartphone,
  AlertCircle,
  CheckCircle,
  PauseCircle,
} from 'lucide-react'
import {
  getOverDriveStatus,
  checkAuthStatus,
  getOverDriveCheckouts,
  getOverDriveHolds,
  returnOverDriveTitle,
  cancelOverDriveHold,
  getOverDriveDownloadLink,
  OverDriveCheckout,
  OverDriveHold,
  OverDriveIntegrationStatus,
  formatOverDriveFormat,
} from '../../api/overdrive-api'
import ConfirmDialog from '../ConfirmDialog'

interface DigitalContentSectionProps {
  token: string
  onAuthRequired?: () => void
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr)
  const now = new Date()
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

function isExpiringSoon(dateStr: string): boolean {
  return daysUntil(dateStr) <= 3
}

function isExpired(dateStr: string): boolean {
  return new Date(dateStr) < new Date()
}

export const DigitalContentSection: React.FC<DigitalContentSectionProps> = ({
  token,
  onAuthRequired,
}) => {
  const [status, setStatus] = useState<OverDriveIntegrationStatus | null>(null)
  const [authenticated, setAuthenticated] = useState(false)
  const [checkouts, setCheckouts] = useState<OverDriveCheckout[]>([])
  const [holds, setHolds] = useState<OverDriveHold[]>([])
  const [loading, setLoading] = useState(true)
  const [returningId, setReturningId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<'checkouts' | 'holds'>('checkouts')
  const [error, setError] = useState<string | null>(null)
  const [confirmReturnId, setConfirmReturnId] = useState<number | null>(null)
  const [confirmCancelHoldId, setConfirmCancelHoldId] = useState<number | null>(null)
  const checkoutToReturn = checkouts.find((c) => c.id === confirmReturnId)
  const holdToCancel = holds.find((h) => h.id === confirmCancelHoldId)

  useEffect(() => {
    loadData()
  }, [token])

  async function loadData() {
    setLoading(true)
    setError(null)

    try {
      // Check integration status
      const integrationStatus = await getOverDriveStatus()
      setStatus(integrationStatus)

      if (!integrationStatus.enabled) {
        setLoading(false)
        return
      }

      // Check patron authentication
      const authStatus = await checkAuthStatus(token)
      setAuthenticated(authStatus.authenticated)

      if (authStatus.authenticated) {
        // Load checkouts and holds
        const [checkoutsData, holdsData] = await Promise.all([
          getOverDriveCheckouts(token),
          getOverDriveHolds(token),
        ])
        setCheckouts(checkoutsData)
        setHolds(holdsData)
      }
    } catch (_err) {
      setError('Failed to load digital content')
    } finally {
      setLoading(false)
    }
  }

  async function handleReturn(checkoutId: number) {
    setReturningId(checkoutId)
    try {
      await returnOverDriveTitle(token, checkoutId)
      setCheckouts((prev) => prev.filter((c) => c.id !== checkoutId))
    } catch (_err) {
      setError('Failed to return title')
    } finally {
      setReturningId(null)
    }
  }

  async function handleCancelHold(holdId: number) {
    setCancellingId(holdId)
    try {
      await cancelOverDriveHold(token, holdId)
      setHolds((prev) => prev.filter((h) => h.id !== holdId))
    } catch (_err) {
      setError('Failed to cancel hold')
    } finally {
      setCancellingId(null)
    }
  }

  async function handleDownload(checkout: OverDriveCheckout) {
    try {
      const result = await getOverDriveDownloadLink(token, checkout.id, checkout.format)
      if (result.download_url) {
        window.open(result.download_url, '_blank')
      }
    } catch (_err) {
      setError('Failed to get download link')
    }
  }

  // OverDrive contract cancelled
  return (
    <div className="bg-earth-50 dark:bg-earth-800 rounded-lg p-6 text-center">
      <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-2">Digital Library</h2>
      <p className="text-earth-600 dark:text-earth-400 text-sm">
        We ended our OverDrive/Libby contract. Check out our <a href="/indie/discover" className="text-sage-600 hover:underline">Indie Authors catalog</a> and <a href="/digital" className="text-sage-600 hover:underline">Digital Resources</a> page for alternatives.
      </p>
    </div>
  )

  // Original OverDrive code preserved below - re-enable when needed
  /* eslint-disable no-unreachable */
  if (status && !status.enabled) {
    return null
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
            Digital Library
          </h2>
          {status?.library_name && (
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              via {status.library_name}
            </span>
          )}
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : !authenticated ? (
        <div className="text-center py-12 bg-cream dark:bg-earth-800 rounded-xl border-2 border-sage/20">
          <Smartphone className="w-12 h-12 text-sage/50 mx-auto mb-3" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Get started with digital borrowing
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-2 max-w-md mx-auto">
            Connect your library card to borrow eBooks and audiobooks for free through the Libby app.
            It works on phones, tablets, and computers.
          </p>
          <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70 mb-4 max-w-md mx-auto">
            All you need is your library card number. If you're not sure how, our staff can walk you through
            it in person or over the phone - just ask!
          </p>
          <button
            onClick={onAuthRequired}
            className="px-6 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
          >
            Connect Library Card
          </button>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b border-sage/20 dark:border-earth-500">
            <button
              onClick={() => setActiveTab('checkouts')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'checkouts'
                  ? 'text-lsc-orange border-b-2 border-lsc-orange'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark'
              }`}
            >
              <span className="flex items-center gap-2">
                <Book className="w-4 h-4" />
                Checkouts ({checkouts.length})
              </span>
            </button>
            <button
              onClick={() => setActiveTab('holds')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'holds'
                  ? 'text-lsc-orange border-b-2 border-lsc-orange'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark'
              }`}
            >
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Holds ({holds.length})
              </span>
            </button>
          </div>

          {/* Checkouts Tab */}
          {activeTab === 'checkouts' && (
            <div>
              {checkouts.length === 0 ? (
                <div className="text-center py-12">
                  <Book className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    No digital checkouts yet
                  </p>
                  <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70 mt-1 max-w-sm mx-auto">
                    Search the catalog for eBooks and audiobooks. Digital items are borrowed instantly -
                    no trip to the library needed! They return automatically, so no late fees.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {checkouts.map((checkout) => (
                    <div
                      key={checkout.id}
                      className={`p-4 rounded-xl border-2 ${
                        isExpired(checkout.expires_at)
                          ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20'
                          : isExpiringSoon(checkout.expires_at)
                          ? 'border-amber/50 bg-amber/10'
                          : 'border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        {/* Cover image */}
                        {checkout.cover_url ? (
                          <img
                            src={checkout.cover_url}
                            alt={checkout.title}
                            className="w-16 h-24 object-cover rounded-lg shadow"
                          />
                        ) : (
                          <div className="w-16 h-24 bg-sage/20 rounded-lg flex items-center justify-center">
                            {checkout.format.includes('audiobook') ? (
                              <Headphones className="w-8 h-8 text-sage/50" />
                            ) : (
                              <Book className="w-8 h-8 text-sage/50" />
                            )}
                          </div>
                        )}

                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                                {checkout.title}
                              </h3>
                              {checkout.author && (
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  by {checkout.author}
                                </p>
                              )}
                              <span className="inline-block mt-1 px-2 py-0.5 text-xs bg-sage/20 text-sage rounded-full">
                                {formatOverDriveFormat(checkout.format)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 mt-3 text-sm">
                            <div
                              className={`flex items-center gap-1 ${
                                isExpired(checkout.expires_at)
                                  ? 'text-red-600 font-semibold'
                                  : isExpiringSoon(checkout.expires_at)
                                  ? 'text-amber font-semibold'
                                  : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                              }`}
                            >
                              <Calendar className="w-4 h-4" />
                              <span>
                                {isExpired(checkout.expires_at)
                                  ? 'Returned automatically - no late fees'
                                  : `Returns automatically: ${formatDate(checkout.expires_at)}`}
                              </span>
                              {isExpiringSoon(checkout.expires_at) &&
                                !isExpired(checkout.expires_at) && (
                                  <span className="text-xs font-normal ml-1">(finish reading soon)</span>
                                )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 mt-3">
                            {checkout.download_url && (
                              <button
                                onClick={() => handleDownload(checkout)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-xl hover:bg-lsc-orange/90 transition-colors"
                              >
                                <Download className="w-4 h-4" />
                                Download
                              </button>
                            )}
                            <a
                              href="https://libbyapp.com"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 px-3 py-1.5 bg-sage/20 text-sage text-sm rounded-xl hover:bg-sage/30 transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                              Open in Libby
                            </a>
                            <button
                              onClick={() => setConfirmReturnId(checkout.id)}
                              disabled={returningId === checkout.id}
                              className="flex items-center gap-1 px-3 py-1.5 text-red-600 text-sm hover:bg-red-50 dark:bg-red-900/20 rounded-xl transition-colors disabled:opacity-50"
                            >
                              {returningId === checkout.id ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : (
                                <X className="w-4 h-4" />
                              )}
                              Return Early
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Holds Tab */}
          {activeTab === 'holds' && (
            <div>
              {holds.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No digital holds</p>
                  <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70 mt-1 max-w-sm mx-auto">
                    If a digital title is checked out by someone else, you can place a hold.
                    Your spot is saved and we'll notify you when it's available - it will be
                    delivered automatically to your device.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {holds.map((hold) => (
                    <div
                      key={hold.id}
                      className="p-4 rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800"
                    >
                      <div className="flex items-start gap-4">
                        {/* Cover image */}
                        {hold.cover_url ? (
                          <img
                            src={hold.cover_url}
                            alt={hold.title}
                            className="w-16 h-24 object-cover rounded-lg shadow"
                          />
                        ) : (
                          <div className="w-16 h-24 bg-sage/20 rounded-lg flex items-center justify-center">
                            <Book className="w-8 h-8 text-sage/50" />
                          </div>
                        )}

                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                                  {hold.title}
                                </h3>
                                <span
                                  className={`px-2 py-0.5 text-xs rounded-full font-medium flex items-center gap-1 ${
                                    hold.status === 'ready'
                                      ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                      : hold.status === 'suspended'
                                      ? 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
                                      : 'bg-amber/20 text-amber'
                                  }`}
                                >
                                  {hold.status === 'ready' && (
                                    <CheckCircle className="w-3 h-3" />
                                  )}
                                  {hold.status === 'suspended' && (
                                    <PauseCircle className="w-3 h-3" />
                                  )}
                                  {hold.status}
                                </span>
                              </div>
                              {hold.author && (
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  by {hold.author}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              <span>Placed: {formatDate(hold.created_at)}</span>
                            </div>
                            {hold.status === 'pending' && hold.position && (
                              <div className="flex items-center gap-1">
                                <span>
                                  Position {hold.position}
                                  {hold.total_holds && ` of ${hold.total_holds}`}
                                </span>
                              </div>
                            )}
                            {hold.estimated_wait_days && hold.status === 'pending' && (
                              <div className="flex items-center gap-1 text-amber">
                                <Clock className="w-4 h-4" />
                                <span>~{hold.estimated_wait_days} day wait</span>
                              </div>
                            )}
                            {hold.status === 'ready' && hold.expires_at && (
                              <div className="flex items-center gap-1 text-green-700 dark:text-green-300 font-medium">
                                <AlertCircle className="w-4 h-4" />
                                <span>Ready! Expires: {formatDate(hold.expires_at)}</span>
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 mt-3">
                            {hold.status === 'ready' && (
                              <a
                                href="https://libbyapp.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-xl hover:bg-lsc-orange/90 transition-colors"
                              >
                                <ExternalLink className="w-4 h-4" />
                                Borrow in Libby
                              </a>
                            )}
                            {(hold.status === 'pending' || hold.status === 'suspended') && (
                              <button
                                onClick={() => setConfirmCancelHoldId(hold.id)}
                                disabled={cancellingId === hold.id}
                                className="flex items-center gap-1 px-3 py-1.5 text-red-600 text-sm hover:bg-red-50 dark:bg-red-900/20 rounded-xl transition-colors disabled:opacity-50"
                              >
                                {cancellingId === hold.id ? (
                                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                ) : (
                                  <X className="w-4 h-4" />
                                )}
                                Cancel Hold
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={confirmReturnId !== null}
        title="Return this title early?"
        message={
          checkoutToReturn
            ? `Return "${checkoutToReturn.title}" now? You will lose access immediately and would need to check it out again (if available).`
            : 'Return this title now? You will lose access immediately.'
        }
        confirmText="Yes, return now"
        cancelText="Keep reading"
        confirmVariant="warning"
        onConfirm={() => {
          if (confirmReturnId !== null) {
            handleReturn(confirmReturnId)
          }
          setConfirmReturnId(null)
        }}
        onCancel={() => setConfirmReturnId(null)}
      />

      <ConfirmDialog
        isOpen={confirmCancelHoldId !== null}
        title="Cancel this digital hold?"
        message={
          holdToCancel
            ? `Cancel your hold on "${holdToCancel.title}"${
                holdToCancel.position ? ` (position ${holdToCancel.position} in queue)` : ''
              }? You would need to place a new hold to get back in line.`
            : 'Cancel this hold? You would need to place a new hold to get back in line.'
        }
        confirmText="Yes, cancel hold"
        cancelText="Keep hold"
        confirmVariant="danger"
        onConfirm={() => {
          if (confirmCancelHoldId !== null) {
            handleCancelHold(confirmCancelHoldId)
          }
          setConfirmCancelHoldId(null)
        }}
        onCancel={() => setConfirmCancelHoldId(null)}
      />
    </div>
  )
}
