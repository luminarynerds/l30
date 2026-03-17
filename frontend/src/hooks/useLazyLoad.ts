import * as Sentry from "@sentry/browser"
/**
 * Utility hook for lazy-loading heavy hooks to improve initial bundle size.
 *
 * This hook allows deferring the loading of computationally expensive hooks
 * until they are actually needed, improving Time to Interactive (TTI).
 *
 * Usage:
 *   const useHeavyHook = useLazyHook(() => import('./useHeavyHook'))
 *   const hook = useHeavyHook()
 */

import { useEffect, useState } from 'react'

type HookFunction<T> = () => T
type LazyHookLoader<T> = () => Promise<{ default: HookFunction<T> }>

/**
 * Wraps a hook module import to enable lazy loading.
 * Returns a hook that will load the actual hook on first call.
 */
export function useLazyHook<T>(loader: LazyHookLoader<T>): HookFunction<T> {
  const [hookModule, setHookModule] = useState<HookFunction<T> | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Load the hook module when component mounts
    setLoading(true)
    loader()
      .then((module) => {
        setHookModule(() => module.default)
        setLoading(false)
      })
      .catch((_error) => {
        Sentry.captureMessage('Failed to lazy load hook:', 'warning')
        setLoading(false)
      })
  }, [loader])

  if (!hookModule && loading) {
    // Return a stub that returns undefined during loading
    return (() => undefined) as HookFunction<T>
  }

  if (!hookModule) {
    // Return a stub if loading failed
    return (() => undefined) as HookFunction<T>
  }

  return hookModule
}

/**
 * Deferred loading strategy: Load hooks only when needed.
 * This reduces initial bundle size by deferring non-critical functionality.
 *
 * Heavy hooks that should be lazy-loaded:
 * - useNeurodivergentUX (9KB) - Only needed in neurodivergent components
 * - useServiceWorker (18KB) - Only needed if offline support is enabled
 * - useReconnectingWebSocket (13KB) - Only needed for WebSocket features
 */
