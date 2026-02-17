/**
 * Hook for managing staff catalog operations
 */

import { useState, useCallback } from 'react'
import { fetchApi } from '@/lib/api-client'
import toast from 'react-hot-toast'

export interface CatalogItem {
  id: number
  title: string
  author?: string
  isbn?: string
  barcode?: string
  item_type?: string
  status?: string
  availability?: string
  total_copies?: number
  available_copies?: number
  created_at?: string
}

export interface CatalogSearchResult {
  items: CatalogItem[]
  total: number
  page: number
  per_page: number
}

interface UseCatalogReturn {
  catalogItems: CatalogItem[]
  isLoadingList: boolean
  selectedItem: CatalogItem | null
  isLoadingDetail: boolean
  totalItems: number
  currentPage: number
  perPage: number
  searchQuery: string
  setSearchQuery: (query: string) => void
  loadCatalog: (page?: number) => Promise<void>
  selectItem: (item: CatalogItem) => Promise<void>
  setSelectedItem: (item: CatalogItem | null) => void
}

export function useCatalog(token: string | null): UseCatalogReturn {
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([])
  const [isLoadingList, setIsLoadingList] = useState(false)
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [totalItems, setTotalItems] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const perPage = 20

  const loadCatalog = useCallback(
    async (page = 1) => {
      if (!token) return
      setIsLoadingList(true)
      try {
        const params = new URLSearchParams()
        if (searchQuery) params.set('search', searchQuery)
        params.set('page', page.toString())
        params.set('limit', perPage.toString())

        const result = await fetchApi<CatalogSearchResult>(
          `/staff/catalog/items?${params}`,
          { token }
        )
        setCatalogItems(result.items)
        setTotalItems(result.total)
        setCurrentPage(page)
      } catch {
        toast.error('Failed to load catalog items')
      } finally {
        setIsLoadingList(false)
      }
    },
    [token, searchQuery]
  )

  const selectItem = useCallback(
    async (item: CatalogItem) => {
      if (!token) return
      setIsLoadingDetail(true)
      try {
        const detail = await fetchApi<CatalogItem>(
          `/staff/catalog/items/${item.id}`,
          { token }
        )
        setSelectedItem(detail)
      } catch {
        // Fallback to the basic item if detail fetch fails
        setSelectedItem(item)
      } finally {
        setIsLoadingDetail(false)
      }
    },
    [token]
  )

  return {
    catalogItems,
    isLoadingList,
    selectedItem,
    isLoadingDetail,
    totalItems,
    currentPage,
    perPage,
    searchQuery,
    setSearchQuery,
    loadCatalog,
    selectItem,
    setSelectedItem,
  }
}
