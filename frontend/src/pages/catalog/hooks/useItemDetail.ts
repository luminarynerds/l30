import { useQuery } from '@tanstack/react-query'
import { getCatalogItem, type CatalogItem } from '@/api/api'

/**
 * Hook for loading catalog item details
 * Handles fetching and auto-refreshing item data
 */
export function useItemDetail(id: number | undefined) {
  const {
    data: item,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['catalog-item', id],
    queryFn: () => getCatalogItem(Number(id)),
    enabled: !!id,
    refetchInterval: 15000,
    refetchIntervalInBackground: true,
  })

  return { item, isLoading, error, refetch }
}
