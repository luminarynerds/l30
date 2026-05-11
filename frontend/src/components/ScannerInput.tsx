/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { ScanLine, CheckCircle, AlertTriangle } from 'lucide-react'

interface ScannerInputProps {
  onScan: (barcode: string) => void | Promise<void>
  placeholder?: string
  autoFocus?: boolean
  autoClear?: boolean
  disabled?: boolean
  label?: string
  lastResult?: { success: boolean; message: string } | null
  className?: string
}

// Minimal beep via Web Audio API
function playBeep() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 1200
    gain.gain.value = 0.08
    osc.start()
    osc.stop(ctx.currentTime + 0.08)
    osc.onended = () => ctx.close()
  } catch {
    // Audio not available -- silent fallback
  }
}

export function ScannerInput({
  onScan,
  placeholder = 'Scan barcode...',
  autoFocus = true,
  autoClear = true,
  disabled = false,
  label,
  lastResult = null,
  className = '',
}: ScannerInputProps) {
  const [value, setValue] = useState('')
  const [lastScanned, setLastScanned] = useState<string | null>(null)
  const [flash, setFlash] = useState<'success' | 'error' | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastScanRef = useRef<{ barcode: string; time: number }>({ barcode: '', time: 0 })

  // Flash feedback when lastResult changes
  useEffect(() => {
    if (!lastResult) return
    const type = lastResult.success ? 'success' : 'error'
    setFlash(type)
    const timer = setTimeout(() => setFlash(null), 600)
    return () => clearTimeout(timer)
  }, [lastResult])

  // F1 global shortcut to focus
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'F1') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const barcode = value.trim()
      if (!barcode || disabled) return

      // Debounce duplicate scans within 500ms
      const now = Date.now()
      if (
        barcode === lastScanRef.current.barcode &&
        now - lastScanRef.current.time < 500
      ) {
        return
      }
      lastScanRef.current = { barcode, time: now }

      playBeep()
      setLastScanned(barcode)

      try {
        await onScan(barcode)
      } finally {
        if (autoClear) {
          setValue('')
        }
        inputRef.current?.focus()
      }
    },
    [value, disabled, autoClear, onScan]
  )

  const flashClass =
    flash === 'success'
      ? 'ring-2 ring-status-success-500 bg-status-success-50 dark:bg-status-success-900/20'
      : flash === 'error'
        ? 'ring-2 ring-status-danger-500 bg-status-danger-50 dark:bg-status-danger-900/20'
        : ''

  return (
    <div className={className}>
      <form onSubmit={handleSubmit} className="flex gap-3 items-end">
        <div className="flex-1">
          {label && (
            <label
              htmlFor="scanner-input"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
            >
              {label}
            </label>
          )}
          <input
            ref={inputRef}
            id="scanner-input"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            autoFocus={autoFocus}
            autoComplete="off"
            disabled={disabled}
            className={`w-full px-4 py-3 text-lg rounded-xl border border-lsc-border dark:border-earth-600 bg-earth-50 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose disabled:opacity-50 transition-all min-h-[44px] ${flashClass}`}
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-xl bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px]"
        >
          <ScanLine className="w-4 h-4" aria-hidden="true" />
          Scan
        </button>
      </form>

      {/* Feedback from lastResult */}
      {lastResult && (
        <div
          role="status"
          className={`mt-3 p-3 rounded-xl text-sm flex items-center gap-2 ${
            lastResult.success
              ? 'bg-status-success-50 dark:bg-status-success-900/20 text-status-success-800 dark:text-status-success-300'
              : 'bg-status-danger-50 dark:bg-status-danger-900/20 text-status-danger-800 dark:text-status-danger-300'
          }`}
        >
          {lastResult.success ? (
            <CheckCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          )}
          {lastResult.message}
        </div>
      )}

      {/* Last scanned barcode */}
      {lastScanned && (
        <p className="mt-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/40">
          Last scanned: {lastScanned}
        </p>
      )}
    </div>
  )
}

export default ScannerInput
