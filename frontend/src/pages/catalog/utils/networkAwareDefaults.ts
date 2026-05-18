/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Read-once network defaults for catalog UI.
 *
 * Used in `useState` initializers, so this must be a pure synchronous read of
 * `navigator.connection` at mount time -- not a hook. Reactive listening on
 * connection changes is out of scope: patrons explicitly toggling the UI
 * remains the override of record.
 *
 * Browser support note: `NetworkInformation` is Chromium/Edge/Opera/Samsung
 * Internet only. Safari and Firefox return `undefined`, so the helper falls
 * through to "no auto-hide", which is the safe default.
 */

interface NetworkInformationLike {
  saveData?: boolean
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g' | string
}

function readConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nav = navigator as any
  return (nav.connection || nav.mozConnection || nav.webkitConnection || null) as NetworkInformationLike | null
}

/**
 * True when the browser tells us the user is on a metered/slow connection.
 * Honors Data Saver (`saveData`) and `effectiveType` of `2g` / `slow-2g`.
 */
export function shouldAutoHideCoversForNetwork(): boolean {
  const conn = readConnection()
  if (!conn) return false
  if (conn.saveData === true) return true
  if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return true
  return false
}

/**
 * Initial value for the catalog "hide covers" toggle.
 *
 * Precedence:
 *   1. Existing `localStorage` value (explicit patron choice always wins).
 *   2. Network signal (data-saver or 2g/slow-2g) -> true.
 *   3. false (current default).
 *
 * Returns `{ value, autoApplied }` so the UI can surface a dismissible notice
 * only when the default came from the network signal, not from a saved choice.
 */
export function getInitialHideCovers(storageKey: string = 'catalog-hide-covers'): {
  value: boolean
  autoApplied: boolean
} {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored !== null) {
      return { value: stored === 'true', autoApplied: false }
    }
  } catch {
    // localStorage unavailable (private mode, sandboxed iframe) -- fall through.
  }
  const auto = shouldAutoHideCoversForNetwork()
  return { value: auto, autoApplied: auto }
}
