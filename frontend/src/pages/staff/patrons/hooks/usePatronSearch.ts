/**
 * Hook for managing patron search functionality
 */

import { useState, useCallback, useEffect, useMemo } from "react"
import { searchPatrons, Patron } from "../../../../api/api"
import type { PatronSortField, SortDirection } from "../../../../services/staff-api/patrons"
import toast from "react-hot-toast"
import { StatusFilter } from "../types"

export type { PatronSortField, SortDirection }

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number]

interface UsePatronSearchReturn {
  patrons: Patron[]
  totalPatrons: number
  currentPage: number
  perPage: PageSize
  totalPages: number
  searchQuery: string
  statusFilter: StatusFilter
  isSearching: boolean
  sortBy: PatronSortField
  sortDirection: SortDirection
  setSearchQuery: (query: string) => void
  setStatusFilter: (filter: StatusFilter) => void
  setCurrentPage: (page: number) => void
  setPerPage: (perPage: PageSize) => void
  updateSort: (field: PatronSortField) => void
  performSearch: () => Promise<void>
  handleSearch: (e: React.FormEvent) => void
}

export function usePatronSearch(token: string | null, isAuthenticated: boolean): UsePatronSearchReturn {
  const [patrons, setPatrons] = useState<Patron[]>([])
  const [totalPatrons, setTotalPatrons] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPageState] = useState<PageSize>(25)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilterState] = useState<StatusFilter>("all")
  const [isSearching, setIsSearching] = useState(false)
  const [sortBy, setSortBy] = useState<PatronSortField>("name")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  const performSearch = useCallback(async () => {
    if (!token) return
    setIsSearching(true)
    try {
      const result = await searchPatrons(
        token,
        searchQuery,
        currentPage,
        { sortBy, sortDirection },
        statusFilter,
        perPage
      )
      setPatrons(result.patrons)
      setTotalPatrons(result.total)
    } catch {
      toast.error("Failed to load patrons")
    } finally {
      setIsSearching(false)
    }
  }, [token, searchQuery, currentPage, statusFilter, sortBy, sortDirection, perPage])

  // Load initial patrons
  useEffect(() => {
    if (token && isAuthenticated) {
      performSearch()
    }
  }, [token, isAuthenticated, currentPage, statusFilter, sortBy, sortDirection, perPage, performSearch])

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    performSearch()
  }, [performSearch])

  const setStatusFilter = useCallback((filter: StatusFilter) => {
    setStatusFilterState(filter)
    setCurrentPage(1)
  }, [])

  const setPerPage = useCallback((nextPerPage: PageSize) => {
    setPerPageState(nextPerPage)
    setCurrentPage(1)
  }, [])

  const updateSort = useCallback((field: PatronSortField) => {
    setSortBy((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === "asc" ? "desc" : "asc"))
      } else {
        setSortDirection("asc")
      }
      return field
    })
    setCurrentPage(1)
  }, [])

  const totalPages = useMemo(() => Math.ceil(totalPatrons / perPage), [totalPatrons, perPage])

  return {
    patrons,
    totalPatrons,
    currentPage,
    perPage,
    totalPages,
    searchQuery,
    statusFilter,
    isSearching,
    sortBy,
    sortDirection,
    setSearchQuery,
    setStatusFilter,
    setCurrentPage,
    setPerPage,
    updateSort,
    performSearch,
    handleSearch,
  }
}
