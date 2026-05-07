/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy, type ComponentType } from 'react'

const CHUNK_ERROR_PATTERNS = [
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'Loading chunk',
  'ChunkLoadError',
]

const shouldHandleChunkError = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : String(error)
  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern))
}

/**
 * Wraps React.lazy imports to recover from stale chunk references after deploys.
 *
 * Behavior:
 * - retries the import once immediately
 * - if it still fails with a known chunk-load error, forces one hard reload
 * - uses sessionStorage guard to prevent infinite reload loops
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const lazyWithRetry = <T extends { default: ComponentType<any> }>(
  importer: () => Promise<T>,
  key: string,
) => {
  const reloadKey = `lazy-retry:${key}`

  return lazy(async () => {
    try {
      return await importer()
    } catch (firstError) {
      // quick retry for transient network hiccups
      try {
        return await importer()
      } catch (secondError) {
        if (typeof window !== 'undefined' && shouldHandleChunkError(secondError)) {
          const hasReloaded = window.sessionStorage.getItem(reloadKey) === '1'
          if (!hasReloaded) {
            window.sessionStorage.setItem(reloadKey, '1')
            window.location.reload()
            // keep promise pending while reload occurs
            return new Promise<never>(() => undefined)
          }

          // cleanup marker if we already attempted recovery this session
          window.sessionStorage.removeItem(reloadKey)
        }

        throw secondError instanceof Error ? secondError : firstError
      }
    }
  })
}
