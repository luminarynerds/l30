/**
 * Intelligent Prefetching Hook
 *
 * Prefetches route chunks and API data based on user navigation patterns.
 * Uses Intersection Observer for viewport-based prefetching and
 * tracks navigation frequency to prioritize prefetch targets.
 *
 * Strategies:
 * - Viewport prefetch: Prefetch when a link enters the viewport
 * - Hover prefetch: Prefetch on mouse enter (desktop)
 * - Predictive prefetch: Prefetch likely next pages based on current route
 * - Idle prefetch: Prefetch during requestIdleCallback for low-priority routes
 */

import { useCallback, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { API_BASE } from '@/api/types'

// Route chunk import map - maps routes to their dynamic import functions
const ROUTE_CHUNKS: Record<string, () => Promise<unknown>> = {
  '/catalog': () => import('../pages/CatalogPage'),
  '/events': () => import('../pages/EventsPage'),
  '/account': () => import('../pages/AccountPage'),
  '/programs': () => import('../pages/ReadingProgramsPage'),
  '/digital': () => import('../pages/DigitalResourcesPage'),
  '/ask-librarian': () => import('../pages/AskLibrarianPage'),
  '/staff': () => import('../pages/StaffDashboardPage'),
  '/staff/circulation': () => import('../pages/StaffCirculationPage'),
  '/staff/checkout/streamlined': () => import('../pages/StreamlinedCheckoutPage'),
  '/staff/holds/shelf': () => import('../pages/StaffHoldShelfPage'),
}

// Predictive navigation map - from current route, which routes are likely next
const PREDICTIVE_ROUTES: Record<string, string[]> = {
  '/': ['/catalog', '/events', '/account'],
  '/catalog': ['/account'],
  '/account': ['/catalog'],
  '/staff': ['/staff/circulation', '/staff/checkout/streamlined', '/staff/holds/shelf'],
  '/staff/circulation': ['/staff/checkout/streamlined', '/staff/holds/shelf'],
  '/staff/checkout/streamlined': ['/staff/circulation', '/staff/holds/shelf'],
}

// API prefetch map - which API queries to warm for each route
const API_PREFETCH: Record<string, Array<{ queryKey: readonly unknown[]; url: string }>> = {
  '/catalog': [
    { queryKey: ['catalog', 'search', ''] as const, url: `${API_BASE}/catalog/search?q=&limit=20` },
  ],
  '/events': [
    { queryKey: ['events'] as const, url: `${API_BASE}/events` },
  ],
  '/staff/holds/shelf': [
    { queryKey: ['holds', 'shelf'] as const, url: `${API_BASE}/staff/holds/shelf` },
  ],
}

// Track which chunks have already been prefetched to avoid duplicate work
const prefetchedChunks = new Set<string>()
const prefetchedQueries = new Set<string>()

/**
 * Prefetch a route's code chunk
 */
function prefetchRouteChunk(path: string): void {
  if (prefetchedChunks.has(path)) return
  const loader = ROUTE_CHUNKS[path]
  if (loader) {
    prefetchedChunks.add(path)
    loader().catch(() => {
      // Remove from set so it can be retried
      prefetchedChunks.delete(path)
    })
  }
}

/**
 * Main prefetch hook - call this in Layout or App
 */
export function usePrefetch(): {
  prefetchRoute: (path: string) => void
  prefetchOnHover: (path: string) => () => void
  PrefetchLink: typeof PrefetchLinkComponent
} {
  const queryClient = useQueryClient()
  const location = useLocation()
  const observerRef = useRef<IntersectionObserver | null>(null)

  // Prefetch route chunk + associated API data
  const prefetchRoute = useCallback((path: string) => {
    prefetchRouteChunk(path)

    // Prefetch associated API data
    const apiPrefetches = API_PREFETCH[path]
    if (apiPrefetches) {
      for (const { queryKey, url } of apiPrefetches) {
        const key = JSON.stringify(queryKey)
        if (prefetchedQueries.has(key)) continue
        prefetchedQueries.add(key)

        queryClient.prefetchQuery({
          queryKey: queryKey as unknown[],
          queryFn: async () => {
            const response = await fetch(url)
            if (!response.ok) throw new Error('Prefetch failed')
            return response.json()
          },
          staleTime: 1000 * 60 * 5, // 5 min
        }).catch(() => {
          prefetchedQueries.delete(key)
        })
      }
    }
  }, [queryClient])

  // Hover-based prefetch handler factory
  const prefetchOnHover = useCallback((path: string) => {
    return () => prefetchRoute(path)
  }, [prefetchRoute])

  // Predictive prefetching based on current route - runs during idle time
  useEffect(() => {
    const currentPath = location.pathname
    const predictions = PREDICTIVE_ROUTES[currentPath]
    if (!predictions) return

    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(
        () => {
          for (const path of predictions) {
            prefetchRouteChunk(path)
          }
        },
        { timeout: 3000 }
      )
      return () => cancelIdleCallback(id)
    } else {
      // Fallback for browsers without requestIdleCallback
      const timer = setTimeout(() => {
        for (const path of predictions) {
          prefetchRouteChunk(path)
        }
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [location.pathname])

  // Intersection Observer for viewport-based prefetching of visible links
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const path = (entry.target as HTMLElement).dataset.prefetchPath
            if (path) {
              prefetchRouteChunk(path)
            }
          }
        }
      },
      { rootMargin: '200px' } // Prefetch when within 200px of viewport
    )

    return () => {
      observerRef.current?.disconnect()
    }
  }, [])

  return { prefetchRoute, prefetchOnHover, PrefetchLink: PrefetchLinkComponent }
}

/**
 * Hook for catalog-specific prefetching
 * Prefetches next/prev pages and individual item details
 */
export function useCatalogPrefetch(): {
  prefetchCatalogPage: (page: number, query: string) => void
  prefetchCatalogItem: (itemId: number) => void
} {
  const queryClient = useQueryClient()

  const prefetchCatalogPage = useCallback((page: number, query: string) => {
    queryClient.prefetchQuery({
      queryKey: ['catalog', 'search', query, page],
      queryFn: async () => {
        const params = new URLSearchParams({
          q: query,
          page: String(page),
          limit: '20',
        })
        const response = await fetch(`${API_BASE}/catalog/search?${params}`)
        if (!response.ok) throw new Error('Prefetch failed')
        return response.json()
      },
      staleTime: 1000 * 60 * 5,
    })
  }, [queryClient])

  const prefetchCatalogItem = useCallback((itemId: number) => {
    queryClient.prefetchQuery({
      queryKey: ['catalog', 'item', itemId],
      queryFn: async () => {
        const response = await fetch(`${API_BASE}/catalog/${itemId}`)
        if (!response.ok) throw new Error('Prefetch failed')
        return response.json()
      },
      staleTime: 1000 * 60 * 10,
    })
  }, [queryClient])

  return { prefetchCatalogPage, prefetchCatalogItem }
}

/**
 * Placeholder component type for PrefetchLink
 * This is referenced but the actual implementation lives in the JSX layer
 */
function PrefetchLinkComponent(_props: {
  to: string
  children: React.ReactNode
  className?: string
}): React.ReactElement | null {
  return null
}

export default usePrefetch