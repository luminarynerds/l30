import React from "react"
import { Loader2, Activity, Square, Package, Play, History, ArrowRight } from "lucide-react"
import { CheckInSession } from "@/api/book-drop-api"
import { useTranslation } from '@/i18n'

interface BookDropProcessingPanelProps {
  currentSession: CheckInSession | null
  activeSessions: CheckInSession[]
  barcodeInput: string
  isProcessing: boolean
  onBarcodeChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
  onEndSession: () => void
  onSelectSession: () => void
  onStartSession: () => void
}

interface SessionInfoProps {
  session: CheckInSession
  onEndSession: () => void
  barcodeInput: string
  isProcessing: boolean
  onBarcodeChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
}

const SessionInfo: React.FC<SessionInfoProps> = ({
  session,
  onEndSession,
  barcodeInput,
  isProcessing,
  onBarcodeChange,
  onSubmit,
}) => {
  const { t } = useTranslation()
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A"
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
            <Activity className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
              Session: {session.session_code}
            </h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
              {session.branch_location}
              {session.use_backdating && session.backdate_to && (
                <span className="ml-2 text-amber-600 dark:text-amber-400">
                  | Backdating to {formatDate(session.backdate_to)}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
              {session.total_items}
            </p>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Items Processed</p>
          </div>
          <button
            onClick={onEndSession}
            className="flex items-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/30 rounded-xl transition-colors"
          >
            <Square className="w-4 h-4" />
            End Session
          </button>
        </div>
      </div>

      {/* Session Stats */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-green-600 dark:text-green-400">
            {session.successful_checkins}
          </p>
          <p className="text-xs text-green-700 dark:text-green-300">Successful</p>
        </div>
        <div className="bg-earth-50 dark:bg-earth-800/20 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-brand-accent dark:text-brand-accent-light">
            {session.holds_trapped}
          </p>
          <p className="text-xs text-brand-accent dark:text-brand-accent-light">Holds</p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-purple-600 dark:text-purple-400">
            {session.transits_created}
          </p>
          <p className="text-xs text-purple-700 dark:text-purple-300">Transits</p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-red-600 dark:text-red-400">
            {session.exceptions_count}
          </p>
          <p className="text-xs text-red-700 dark:text-red-300">Exceptions</p>
        </div>
      </div>

      {/* Barcode Input */}
      <form onSubmit={onSubmit} className="flex gap-3">
        <input
          type="text"
          value={barcodeInput}
          onChange={(e) => onBarcodeChange(e.target.value)}
          placeholder={t('bookDropProcessingPanel.scanOrEnterBarcode')}
          autoFocus
          className="flex-1 px-4 py-3 text-lg border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
        />
        <button
          type="submit"
          disabled={isProcessing || !barcodeInput.trim()}
          className="flex items-center gap-2 px-6 py-3 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? (
            <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8m0 8l-6-4m6 4l6-4" />
            </svg>
          )}
          Check In
        </button>
      </form>
    </div>
  )
}

interface NoSessionProps {
  activeSessions: CheckInSession[]
  onStartSession: () => void
  onSelectSession: () => void
}

const NoSession: React.FC<NoSessionProps> = ({
  activeSessions,
  onStartSession,
  onSelectSession,
}) => {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-8 text-center">
      <Package className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
      <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
        No Active Session
      </h3>
      <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
        Start a new session or select an active session to process returns
      </p>
      <div className="flex justify-center gap-3">
        <button
          onClick={onStartSession}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
        >
          <Play className="w-4 h-4" />
          Start New Session
        </button>
        {activeSessions.length > 0 && (
          <button
            onClick={onSelectSession}
            className="inline-flex items-center gap-2 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface/30 transition-colors"
          >
            <History className="w-4 h-4" />
            View Active Sessions ({activeSessions.length})
          </button>
        )}
      </div>
    </div>
  )
}

export const BookDropProcessingPanel: React.FC<BookDropProcessingPanelProps> = ({
  currentSession,
  activeSessions,
  barcodeInput,
  isProcessing,
  onBarcodeChange,
  onSubmit,
  onEndSession,
  onSelectSession,
  onStartSession,
}) => {
  return currentSession ? (
    <SessionInfo
      session={currentSession}
      onEndSession={onEndSession}
      barcodeInput={barcodeInput}
      isProcessing={isProcessing}
      onBarcodeChange={onBarcodeChange}
      onSubmit={onSubmit}
    />
  ) : (
    <NoSession
      activeSessions={activeSessions}
      onStartSession={onStartSession}
      onSelectSession={onSelectSession}
    />
  )
}
