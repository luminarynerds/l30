/**
 * usePrefetch - Intelligent route-aware prefetching for catalog browsing
 *
 * Prefetches data and route chunks based on user navigation patterns.
 * Uses Intersection Observer for viewport-based prefetching and
 * mouse/touch intent detection for predictive loading.
 *
 * Key strategies:
 * - Prefetch catalog item details when cards enter viewport
 * - Prefetch adjacent pages when user scrolls near bottom
 * - Prefetch route chunks on link hover/focus (150ms delay to avoid waste)
 * - Prefetch holds/checkout data when user navigates toward account
 */

import { useCallback, useRef, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'

// Minimum delay before triggering prefetch on hover (ms)
const HOVER_PREFETCH_DELAY = 150

// Track what's already been prefetched to avoid duplicates
const prefetchedRoutes = new Set<string>()
const prefetchedQueries = new Set<string>()

/**
 * Route chunk prefetch map - maps route patterns to their dynamic import
 * This enables preloading the JS chunk before navigation occurs
 */
const ROUTE_CHUNK_MAP: Record<string, () => Promise<unknown>> = {
  '/catalog': () => import('@/pages/CatalogPage'),
  '/catalog/': () => import('@/pages/CatalogItemPage'),
  '/account': () => import('@/pages/AccountPage'),
  '/events': () => import('@/pages/EventsPage'),
  '/staff/circulation': () => import('@/pages/StaffCirculationPage'),
  '/staff/checkout/streamlined': () => import('@/pages/StreamlinedCheckoutPage'),
  '/staff/holds/shelf': () => import('@/pages/StaffHoldShelfPage'),
}

/**
 * Prefetch a route's JS chunk
 */
function prefetchRouteChunk(path: string): void {
  if (prefetchedRoutes.has(path)) return

  // Find matching route pattern
  for (const [pattern, loader] of Object.entries(ROUTE_CHUNK_MAP)) {
    if (path === pattern || (pattern.endsWith('/') && path.startsWith(pattern))) {
      prefetchedRoutes.add(path)
      // Use requestIdleCallback if available, otherwise setTimeout
      const schedule = typeof requestIdleCallback !== 'undefined'
        ? requestIdleCallback
        : (cb: () => void) => setTimeout(cb, 1)
      schedule(() => {
        loader().catch(() => {
          // Silently fail - this is a perf optimization, not critical
          prefetchedRoutes.delete(path)
        })
      })
      break
    }
  }
}

/**
 * Hook for prefetching catalog item data when cards enter viewport
 */
export function useCatalogPrefetch() {
  const queryClient = useQueryClient()
  const observerRef = useRef<IntersectionObserver | null>(null)

  // Create observer that prefetches item details when cards are near viewport
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const itemId = entry.target.getAttribute('data-item-id')
            if (itemId && !prefetchedQueries.has(`catalog-item-${itemId}`)) {
              prefetchedQueries.add(`catalog-item-${itemId}`)
              queryClient.prefetchQuery({
                queryKey: ['catalog-item', itemId],
                queryFn: () => fetchApi(`/catalog/${itemId}`),
                staleTime: 1000 * 60 * 5, // 5 min
              })
            }
          }
        }
      },
      {
        // Start prefetching when item is 200px from viewport
        rootMargin: '200px 0px',
        threshold: 0,
      }
    )

    return () => {
      observerRef.current?.disconnect()
    }
  }, [queryClient])

  // Callback to observe a catalog item card element
  const observeItem = useCallback((element: HTMLElement | null) => {
    if (element && observerRef.current) {
      observerRef.current.observe(element)
    }
  }, [])

  // Callback to unobserve an item
  const unobserveItem = useCallback((element: HTMLElement | null) => {
    if (element && observerRef.current) {
      observerRef.current.unobserve(element)
    }
  }, [])

  return { observeItem, unobserveItem }
}

/**
 * Hook for link-level prefetching on hover/focus
 *
 * Usage:
 *   const { onMouseEnter, onFocus } = useLinkPrefetch('/catalog/123')
 *   <Link to="/catalog/123" onMouseEnter={onMouseEnter} onFocus={onFocus}>
 */
export function useLinkPrefetch(to: string, queryKey?: string[], queryFn?: () => Promise<unknown>) {
  const queryClient = useQueryClient()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const triggerPrefetch = useCallback(() => {
    timerRef.current = setTimeout(() => {
      // Prefetch the route's JS chunk
      prefetchRouteChunk(to)

      // Prefetch associated data if query is provided
      if (queryKey && queryFn && !prefetchedQueries.has(queryKey.join('-'))) {
        prefetchedQueries.add(queryKey.join('-'))
        queryClient.prefetchQuery({
          queryKey,
          queryFn,
          staleTime: 1000 * 60 * 5,
        })
      }
    }, HOVER_PREFETCH_DELAY)
  }, [to, queryKey, queryFn, queryClient])

  const cancelPrefetch = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return {
    onMouseEnter: triggerPrefetch,
    onFocus: triggerPrefetch,
    onMouseLeave: cancelPrefetch,
    onBlur: cancelPrefetch,
  }
}

/**
 * Hook for prefetching patron account data (holds, checkouts)
 * Triggered when user shows intent to visit account-related pages
 */
export function useAccountPrefetch(token: string | null) {
  const queryClient = useQueryClient()

  const prefetchAccountData = useCallback(() => {
    if (!token) return

    // Prefetch holds
    if (!prefetchedQueries.has('my-holds')) {
      prefetchedQueries.add('my-holds')
      queryClient.prefetchQuery({
        queryKey: ['my-holds'],
        queryFn: () => fetchApi('/circulation/holds', { token }),
        staleTime: 1000 * 60 * 2, // 2 min for real-time data
      })
    }

    // Prefetch checkouts
    if (!prefetchedQueries.has('my-checkouts')) {
      prefetchedQueries.add('my-checkouts')
      queryClient.prefetchQuery({
        queryKey: ['my-checkouts'],
        queryFn: () => fetchApi('/circulation/checkouts', { token }),
        staleTime: 1000 * 60 * 2,
      })
    }

    // Prefetch fines summary
    if (!prefetchedQueries.has('my-fines-summary')) {
      prefetchedQueries.add('my-fines-summary')
      queryClient.prefetchQuery({
        queryKey: ['my-fines-summary'],
        queryFn: () => fetchApi('/circulation/fines/summary', { token }),
        staleTime: 1000 * 60 * 5,
      })
    }
  }, [token, queryClient])

  return { prefetchAccountData }
}

/**
 * Hook for prefetching next/previous catalog search pages
 */
export function useSearchPrefetch(
  currentPage: number,
  totalPages: number,
  searchParams: Record<string, unknown>
) {
  const queryClient = useQueryClient()

  const prefetchAdjacentPages = useCallback(() => {
    // Prefetch next page if available
    if (currentPage < totalPages) {
      const nextParams = { ...searchParams, page: currentPage + 1 }
      const key = `catalog-search-page-${currentPage + 1}`
      if (!prefetchedQueries.has(key)) {
        prefetchedQueries.add(key)
        queryClient.prefetchQuery({
          queryKey: ['catalog', nextParams],
          queryFn: () => fetchApi('/catalog/search', {
            method: 'POST',
            body: nextParams,
          }),
          staleTime: 1000 * 60 * 3,
        })
      }
    }
  }, [currentPage, totalPages, searchParams, queryClient])

  return { prefetchAdjacentPages }
}

/**
 * Clear the prefetch cache (e.g., on logout)
 */
export function clearPrefetchCache(): void {
  prefetchedRoutes.clear()
  prefetchedQueries.clear()
}
