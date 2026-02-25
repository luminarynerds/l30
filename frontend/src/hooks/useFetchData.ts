import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * Generic data fetching hook
 * Consolidates 35+ components with loading/error/data states
 * Handles cleanup with isMounted pattern to prevent state updates after unmount
 *
 * @example
 * const { data, loading, error, refetch } = useFetchData(
 *   () => fetchApi<User>('/auth/me', { token }),
 *   [token]
 * )
 */

export interface UseFetchDataOptions<T> {
  /** Initial data value */
  initialData?: T
  /** Error callback */
  onError?: (error: string) => void
}

export interface UseFetchDataReturn<T> {
  /** Fetched data or undefined */
  data: T | undefined
  /** Loading state */
  loading: boolean
  /** Error message or null */
  error: string | null
  /** Refetch the data */
  refetch: () => Promise<void>
  /** Retry after error */
  retry: () => Promise<void>
}

export function useFetchData<T>(
  fetchFn: () => Promise<T>,
  dependencies: React.DependencyList,
  options: UseFetchDataOptions<T> = {}
): UseFetchDataReturn<T> {
  const { initialData, onError } = options
  const [data, setData] = useState<T | undefined>(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Track if component is mounted to prevent state updates after unmount
  const isMountedRef = useRef(true)

  const fetchData = useCallback(async () => {
    if (!isMountedRef.current) return

    setLoading(true)
    setError(null)

    try {
      const result = await fetchFn()
      if (isMountedRef.current) {
        setData(result)
        setError(null)
      }
    } catch (err: unknown) {
      if (!isMountedRef.current) return

      const errorMessage =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Failed to fetch data'

      setError(errorMessage)
      setData(undefined)
      onError?.(errorMessage)
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }, [fetchFn, onError])

  // Initial fetch
  useEffect(() => {
    isMountedRef.current = true
    fetchData()

    return () => {
      isMountedRef.current = false
    }
  }, dependencies)

  const refetch = useCallback(async () => {
    await fetchData()
  }, [fetchData])

  const retry = useCallback(async () => {
    await fetchData()
  }, [fetchData])

  return {
    data,
    loading,
    error,
    refetch,
    retry,
  }
}
