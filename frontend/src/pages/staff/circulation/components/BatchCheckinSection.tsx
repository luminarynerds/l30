/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useCallback, useEffect } from "react"
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Barcode,
  Layers,
  Trash2,
  ClipboardCheck,
  Volume2,
  VolumeX,
} from "lucide-react"
import toast from "react-hot-toast"
import { staffCheckinItem } from "@/api/api"
import type { Checkout } from "@/api/domains/circulation/circulation-api"
import { isValidBarcodeFormat } from "../types"

type ScanStatus = "success" | "error"

interface ScannedItem {
  barcode: string
  status: ScanStatus
  title: string | null
  author: string | null
  message: string
  checkout?: Checkout
  scannedAt: Date
}

interface BatchCheckinSectionProps {
  token: string | null
  onBatchComplete?: () => void
}

// Web Audio API feedback
const audioCtx = typeof window !== "undefined" ? new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)() : null

function playTone(frequency: number, duration: number, type: OscillatorType = "sine") {
  if (!audioCtx) return
  if (audioCtx.state === "suspended") audioCtx.resume()
  const osc = audioCtx.createOscillator()
  const gain = audioCtx.createGain()
  osc.type = type
  osc.frequency.value = frequency
  gain.gain.value = 0.15
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration)
  osc.connect(gain)
  gain.connect(audioCtx.destination)
  osc.start()
  osc.stop(audioCtx.currentTime + duration)
}

function playSuccess() {
  playTone(880, 0.12)
  setTimeout(() => playTone(1100, 0.15), 100)
}

function playError() {
  playTone(220, 0.25, "square")
  setTimeout(() => playTone(180, 0.3, "square"), 200)
}

export function BatchCheckinSection({
  token,
  onBatchComplete,
}: BatchCheckinSectionProps): React.ReactElement {
  const [items, setItems] = useState<ScannedItem[]>([])
  const [barcode, setBarcode] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)
  const listEndRef = useRef<HTMLDivElement>(null)

  const successCount = items.filter((i) => i.status === "success").length
  const errorCount = items.filter((i) => i.status === "error").length

  // Auto-scroll to latest item
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [items.length])

  const handleScan = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const trimmed = barcode.trim().toUpperCase()
      if (!token || !trimmed || !isValidBarcodeFormat(trimmed)) return

      // Prevent duplicate consecutive scans (scanners sometimes double-fire).
      // Tell the staff member what just happened so they don't think the scan
      // was lost.
      if (items.length > 0 && items[items.length - 1]?.barcode === trimmed) {
        toast(`${trimmed} just scanned — ignored as duplicate`, { icon: "↩️" })
        setBarcode("")
        return
      }

      setIsProcessing(true)
      try {
        const result = await staffCheckinItem(token, trimmed)
        const item: ScannedItem = {
          barcode: trimmed,
          status: "success",
          title: result.checkout?.item_title ?? null,
          author: result.checkout?.item_author ?? null,
          message: result.message || "Checked in",
          checkout: result.checkout,
          scannedAt: new Date(),
        }
        setItems((prev) => [...prev, item])
        if (audioEnabled) playSuccess()
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Check-in failed"
        const item: ScannedItem = {
          barcode: trimmed,
          status: "error",
          title: null,
          author: null,
          message,
          scannedAt: new Date(),
        }
        setItems((prev) => [...prev, item])
        if (audioEnabled) playError()
      } finally {
        setIsProcessing(false)
        setBarcode("")
        // Re-focus for next scan
        setTimeout(() => inputRef.current?.focus(), 50)
      }
    },
    [barcode, token, items, audioEnabled],
  )

  const handleClear = useCallback(() => {
    setItems([])
    inputRef.current?.focus()
  }, [])

  const handleCompleteBatch = useCallback(() => {
    setShowSummary(true)
  }, [])

  const handleCloseSummary = useCallback(() => {
    setShowSummary(false)
    setItems([])
    onBatchComplete?.()
    inputRef.current?.focus()
  }, [onBatchComplete])

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
      {/* Header row */}
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Layers className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
          Batch Check-In
        </h2>
        <button
          type="button"
          onClick={() => setAudioEnabled(!audioEnabled)}
          className="p-1.5 rounded-lg text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
          aria-label={audioEnabled ? "Mute audio feedback" : "Enable audio feedback"}
          title={audioEnabled ? "Audio on" : "Audio off"}
        >
          {audioEnabled ? (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scan input */}
      <form onSubmit={handleScan} className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value.toUpperCase())}
            placeholder="Scan barcode..."
            aria-label="Scan item barcode for batch check-in"
            className={`w-full pl-3 pr-10 md:pl-4 md:pr-12 py-2 rounded-xl border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent font-mono text-sm md:text-base transition-colors ${
              isValidBarcodeFormat(barcode)
                ? "border-lsc-rose/50"
                : "border-lsc-border dark:border-earth-700"
            }`}
            autoComplete="off"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {isProcessing ? (
              <Loader2
                className="w-4 h-4 motion-safe:animate-spin text-lsc-rose"
                aria-hidden="true"
              />
            ) : barcode.length > 0 ? (
              <Barcode
                className={`w-4 h-4 ${
                  isValidBarcodeFormat(barcode)
                    ? "text-lsc-rose/70"
                    : "text-lsc-dark/30 dark:text-lsc-cream/60"
                }`}
                aria-hidden="true"
              />
            ) : null}
          </div>
        </div>
        <button
          type="submit"
          disabled={isProcessing || !isValidBarcodeFormat(barcode)}
          className="px-3 md:px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/50 text-white rounded-xl font-medium text-sm md:text-base transition-colors"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : "Scan"}
        </button>
      </form>

      {/* Running count */}
      {items.length > 0 && (
        <>
          <div className="flex items-center justify-between text-sm mb-3">
            <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {items.length}
              </span>{" "}
              scanned,{" "}
              <span className="text-status-success-600 dark:text-status-success-400 font-semibold">
                {successCount} returned
              </span>
              {errorCount > 0 && (
                <>
                  ,{" "}
                  <span className="text-status-danger-600 dark:text-status-danger-400 font-semibold">
                    {errorCount} {errorCount === 1 ? "error" : "errors"}
                  </span>
                </>
              )}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="flex items-center gap-1 px-2 py-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-status-danger-600 dark:hover:text-status-danger-400 hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 rounded-lg transition-colors"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                Clear
              </button>
              <button
                type="button"
                onClick={handleCompleteBatch}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-status-success-600 hover:bg-status-success-700 text-white rounded-lg transition-colors"
              >
                <ClipboardCheck className="w-3 h-3" aria-hidden="true" />
                Complete Batch
              </button>
            </div>
          </div>

          {/* Scanned items list */}
          <div className="max-h-64 overflow-y-auto rounded-lg border border-lsc-border dark:border-earth-700">
            <ul className="divide-y divide-lsc-border dark:divide-earth-700" role="list">
              {items.map((item, idx) => (
                <li
                  key={`${item.barcode}-${idx}`}
                  className={`flex items-start gap-3 px-3 py-2 text-sm ${
                    item.status === "error"
                      ? "bg-status-danger-50 dark:bg-status-danger-900/15"
                      : "bg-lsc-white dark:bg-earth-800"
                  }`}
                >
                  {item.status === "success" ? (
                    <CheckCircle2
                      className="w-4 h-4 mt-0.5 text-status-success-500 shrink-0"
                      aria-label="Success"
                    />
                  ) : (
                    <XCircle
                      className="w-4 h-4 mt-0.5 text-status-danger-500 shrink-0"
                      aria-label="Error"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <code className="text-xs font-mono text-lsc-dark/60 dark:text-lsc-cream/60">
                        {item.barcode}
                      </code>
                      {item.title && (
                        <span className="truncate text-lsc-dark dark:text-lsc-cream font-medium">
                          {item.title}
                        </span>
                      )}
                    </div>
                    {item.author && (
                      <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        {item.author}
                      </span>
                    )}
                    {item.status === "error" && (
                      <p className="text-xs text-status-danger-600 dark:text-status-danger-400 mt-0.5">
                        {item.message}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div ref={listEndRef} />
          </div>
        </>
      )}

      {/* Empty state */}
      {items.length === 0 && (
        <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 text-center py-4">
          Scan items to begin batch check-in. Each barcode is processed immediately.
        </p>
      )}

      {/* Screen reader announcements */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isProcessing
          ? "Processing scan..."
          : items.length > 0
            ? `${items.length} items scanned. ${successCount} returned. ${errorCount} errors.`
            : ""}
      </div>

      {/* Summary modal */}
      {showSummary && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseSummary()
          }}
          onKeyDown={(e) => { if (e.key === 'Escape') handleCloseSummary() }}
          role="presentation"
        >
          <div
            className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full max-h-[80vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Batch check-in summary"
          >
            <div className="p-6">
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                Batch Check-In Summary
              </h3>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center p-3 bg-lsc-cream dark:bg-lsc-brown rounded-xl">
                  <div className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {items.length}
                  </div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    Total Scanned
                  </div>
                </div>
                <div className="text-center p-3 bg-status-success-50 dark:bg-status-success-900/20 rounded-xl">
                  <div className="text-2xl font-bold text-status-success-600 dark:text-status-success-400">
                    {successCount}
                  </div>
                  <div className="text-xs text-status-success-600/70 dark:text-status-success-400/70">Returned</div>
                </div>
                <div className="text-center p-3 bg-status-danger-50 dark:bg-status-danger-900/20 rounded-xl">
                  <div className="text-2xl font-bold text-status-danger-600 dark:text-status-danger-400">
                    {errorCount}
                  </div>
                  <div className="text-xs text-status-danger-600/70 dark:text-status-danger-400/70">Errors</div>
                </div>
              </div>

              {/* Error details */}
              {errorCount > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-status-danger-600 dark:text-status-danger-400 mb-2">
                    Items requiring attention
                  </h4>
                  <ul className="space-y-1">
                    {items
                      .filter((i) => i.status === "error")
                      .map((item, idx) => (
                        <li
                          key={`err-${idx}`}
                          className="flex items-start gap-2 text-sm bg-status-danger-50 dark:bg-status-danger-900/15 rounded-lg px-3 py-2"
                        >
                          <XCircle className="w-4 h-4 mt-0.5 text-status-danger-500 shrink-0" aria-hidden="true" />
                          <div>
                            <code className="font-mono text-xs">{item.barcode}</code>
                            <span className="text-status-danger-600 dark:text-status-danger-400 ml-2">
                              {item.message}
                            </span>
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {/* Success list */}
              {successCount > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-status-success-600 dark:text-status-success-400 mb-2">
                    Successfully returned ({successCount})
                  </h4>
                  <ul className="space-y-1 max-h-40 overflow-y-auto">
                    {items
                      .filter((i) => i.status === "success")
                      .map((item, idx) => (
                        <li
                          key={`ok-${idx}`}
                          className="flex items-center gap-2 text-sm px-3 py-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-status-success-500 shrink-0" aria-hidden="true" />
                          <code className="font-mono text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                            {item.barcode}
                          </code>
                          {item.title && (
                            <span className="truncate text-lsc-dark dark:text-lsc-cream">
                              {item.title}
                            </span>
                          )}
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={handleCloseSummary}
                className="w-full px-4 py-2.5 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
