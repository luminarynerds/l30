/**
 * useFederatedSearchCache Hook
 *
 * Implements client-side caching for federated search results
 * with automatic expiration, hit tracking, and storage management
 */

import { useCallback, useRef, useEffect, useState } from 'react'
import type { FederatedSearchResponse, CachedSearchResult, FederatedSearchQuery } from '../types/federated-search.types'

// ==================== Types ====================

interface CacheStats {
  /** Total number of cached searches */
  totalCached: number
  /** Total cache hits */
  totalHits: number
  /** Cache memory usage in bytes */
  memoryUsage: number
  /** Number of expired entries */
  expiredEntries: number
}

interface UseFederatedSearchCacheOptions {
  /** Maximum cache size in bytes (default 50MB) */
  maxSize?: number
  /** Default cache duration in seconds (default 300) */
  defaultDurationSeconds?: number
  /** Enable automatic cleanup of expired entries */
  autoCleanup?: boolean
  /** Cleanup interval in milliseconds */
  cleanupIntervalMs?: number
}

// ==================== Cache Manager ====================

class CacheManager {
  private cache = new Map<string, CachedSearchResult>()
  private maxSize: number
  private defaultDurationSeconds: number
  private stats = {
    totalHits: 0,
    totalMisses: 0,
  }

  constructor(maxSize = 52428800, defaultDurationSeconds = 300) {
    this.maxSize = maxSize
    this.defaultDurationSeconds = defaultDurationSeconds
  }

  /**
   * Generate cache key from query
   *
   * @internal
   */
  private generateKey(query: FederatedSearchQuery): string {
    const components = [
      query.q,
      query.sources?.sort().join(',') ?? 'all',
      JSON.stringify(query.filters ?? {}),
      query.page?.toString() ?? '1',
      query.perPage?.toString() ?? '20',
      query.sortBy ?? 'relevance',
      query.sortDirection ?? 'desc',
    ]
    return btoa(components.join('|'))
  }

  /**
   * Get cached result
   */
  get(query: FederatedSearchQuery): FederatedSearchResponse | null {
    const key = this.generateKey(query)
    const cached = this.cache.get(key)

    if (!cached) {
      this.stats.totalMisses++
      return null
    }

    // Check if expired
    if (new Date(cached.expiresAt) < new Date()) {
      this.cache.delete(key)
      this.stats.totalMisses++
      return null
    }

    // Update hit count and last accessed
    cached.hitCount++
    cached.lastAccessedAt = new Date().toISOString()
    this.stats.totalHits++

    return cached.data
  }

  /**
   * Set cached result
   */
  set(query: FederatedSearchQuery, data: FederatedSearchResponse, durationSeconds?: number): void {
    const key = this.generateKey(query)
    const now = new Date()
    const expiresAt = new Date(now.getTime() + (durationSeconds ?? this.defaultDurationSeconds) * 1000)

    const cached: CachedSearchResult = {
      cacheKey: key,
      data,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      hitCount: 0,
      lastAccessedAt: now.toISOString(),
    }

    // Check size before adding
    const newSize = this.estimateSize(cached)
    if (this.getTotalSize() + newSize > this.maxSize) {
      // Remove least recently used items
      this.evictLRU()
    }

    this.cache.set(key, cached)
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Clear specific query from cache
   */
  clearQuery(query: FederatedSearchQuery): void {
    const key = this.generateKey(query)
    this.cache.delete(key)
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const expiredCount = Array.from(this.cache.values()).filter(
      item => new Date(item.expiresAt) < new Date()
    ).length

    return {
      totalCached: this.cache.size,
      totalHits: this.stats.totalHits,
      memoryUsage: this.getTotalSize(),
      expiredEntries: expiredCount,
    }
  }

  /**
   * Clean up expired entries
   *
   * @internal
   */
  cleanup(): number {
    const now = new Date()
    let removed = 0

    for (const [key, cached] of this.cache.entries()) {
      if (new Date(cached.expiresAt) < now) {
        this.cache.delete(key)
        removed++
      }
    }

    return removed
  }

  /**
   * Estimate size of a cached result
   *
   * @internal
   */
  private estimateSize(cached: CachedSearchResult): number {
    // Rough estimation: JSON string length * 2 (UTF-16)
    return JSON.stringify(cached).length * 2
  }

  /**
   * Get total cache size
   *
   * @internal
   */
  private getTotalSize(): number {
    let total = 0
    for (const cached of this.cache.values()) {
      total += this.estimateSize(cached)
    }
    return total
  }

  /**
   * Evict least recently used item
   *
   * @internal
   */
  private evictLRU(): void {
    let oldestKey: string | null = null
    let oldestTime = new Date().getTime()

    for (const [key, cached] of this.cache.entries()) {
      const accessTime = new Date(cached.lastAccessedAt).getTime()
      if (accessTime < oldestTime) {
        oldestTime = accessTime
        oldestKey = key
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey)
    }
  }
}

// ==================== Global Cache Instance ====================

let globalCache: CacheManager | null = null

function getGlobalCache(options: UseFederatedSearchCacheOptions): CacheManager {
  if (!globalCache) {
    globalCache = new CacheManager(
      options.maxSize ?? 52428800,
      options.defaultDurationSeconds ?? 300
    )
  }
  return globalCache
}

// ==================== Hook ====================

interface UseFederatedSearchCacheResult {
  /** Get cached result */
  getCached: (query: FederatedSearchQuery) => FederatedSearchResponse | null
  /** Cache a result */
  setCached: (query: FederatedSearchQuery, data: FederatedSearchResponse, durationSeconds?: number) => void
  /** Clear all cache */
  clearCache: () => void
  /** Clear specific query from cache */
  clearQueryCache: (query: FederatedSearchQuery) => void
  /** Get cache statistics */
  getCacheStats: () => CacheStats
  /** Manual cleanup of expired entries */
  cleanup: () => number
}

/**
 * Hook for managing federated search cache
 *
 * Features:
 * - Client-side result caching with expiration
 * - Automatic cleanup of expired entries
 * - LRU eviction when cache is full
 * - Cache statistics tracking
 * - Per-query or global cache operations
 *
 * @param options - Cache configuration
 * @returns Cache management interface
 *
 * @example
 * const { getCached, setCached, clearCache } = useFederatedSearchCache({
 *   maxSize: 50 * 1024 * 1024, // 50MB
 *   defaultDurationSeconds: 300, // 5 minutes
 *   autoCleanup: true
 * })
 *
 * // Use in search component
 * const cached = getCached(query)
 * if (cached) {
 *   // Use cached results
 * } else {
 *   // Fetch and cache
 *   const results = await executeSearch(query)
 *   setCached(query, results)
 * }
 */
export function useFederatedSearchCache(
  options: UseFederatedSearchCacheOptions = {}
): UseFederatedSearchCacheResult {
  const {
    maxSize = 52428800, // 50MB
    defaultDurationSeconds = 300, // 5 minutes
    autoCleanup = true,
    cleanupIntervalMs = 60000, // 1 minute
  } = options

  const cacheRef = useRef<CacheManager>(getGlobalCache({ maxSize, defaultDurationSeconds }))
  const [cleanupInterval, setCleanupInterval] = useState<NodeJS.Timeout | null>(null)

  // Set up automatic cleanup
  useEffect(() => {
    if (!autoCleanup) return

    const interval = setInterval(() => {
      cacheRef.current.cleanup()
    }, cleanupIntervalMs)

    setCleanupInterval(interval)

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [autoCleanup, cleanupIntervalMs])

  const getCached = useCallback(
    (query: FederatedSearchQuery): FederatedSearchResponse | null => {
      return cacheRef.current.get(query)
    },
    []
  )

  const setCached = useCallback(
    (query: FederatedSearchQuery, data: FederatedSearchResponse, durationSeconds?: number) => {
      cacheRef.current.set(query, data, durationSeconds)
    },
    []
  )

  const clearCache = useCallback(() => {
    cacheRef.current.clear()
  }, [])

  const clearQueryCache = useCallback((query: FederatedSearchQuery) => {
    cacheRef.current.clearQuery(query)
  }, [])

  const getCacheStats = useCallback((): CacheStats => {
    return cacheRef.current.getStats()
  }, [])

  const cleanup = useCallback((): number => {
    return cacheRef.current.cleanup()
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cleanupInterval) {
        clearInterval(cleanupInterval)
      }
    }
  }, [cleanupInterval])

  return {
    getCached,
    setCached,
    clearCache,
    clearQueryCache,
    getCacheStats,
    cleanup,
  }
}

export default useFederatedSearchCache
