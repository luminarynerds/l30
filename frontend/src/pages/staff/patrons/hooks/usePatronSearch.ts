/**
 * Hook for managing patron search functionality
 */

import { useState, useCallback, useEffect } from "react"
import { searchPatrons, Patron } from "../../../../api/api"
import toast from "react-hot-toast"
import { StatusFilter } from "../types"

interface UsePatronSearchReturn {
  patrons: Patron[]
  totalPatrons: number
  currentPage: number
  perPage: number
  searchQuery: string
  statusFilter: StatusFilter
  isSearching: boolean
  setSearchQuery: (query: string) => void
  setStatusFilter: (filter: StatusFilter) => void
  setCurrentPage: (page: number) => void
  performSearch: () => Promise<void>
  handleSearch: (e: React.FormEvent) => void
}

export function usePatronSearch(token: string | null, isAuthenticated: boolean): UsePatronSearchReturn {
  const [patrons, setPatrons] = useState<Patron[]>([])
  const [totalPatrons, setTotalPatrons] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage] = useState(10)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSearching, setIsSearching] = useState(false)

  const performSearch = useCallback(async () => {
    if (!token) return
    setIsSearching(true)
    try {
      const result = await searchPatrons(token, searchQuery, currentPage)
      let filteredPatrons = result.patrons
      if (statusFilter === "active") {
        filteredPatrons = filteredPatrons.filter((p) => p.is_active)
      } else if (statusFilter === "blocked") {
        filteredPatrons = filteredPatrons.filter((p) => !p.is_active)
      }
      setPatrons(filteredPatrons)
      setTotalPatrons(result.total)
    } catch {
      toast.error("Failed to load patrons")
    } finally {
      setIsSearching(false)
    }
  }, [token, searchQuery, currentPage, statusFilter])

  // Load initial patrons
  useEffect(() => {
    if (token && isAuthenticated) {
      performSearch()
    }
  }, [token, isAuthenticated, currentPage, statusFilter, performSearch])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    performSearch()
  }

  return {
    patrons,
    totalPatrons,
    currentPage,
    perPage,
    searchQuery,
    statusFilter,
    isSearching,
    setSearchQuery,
    setStatusFilter,
    setCurrentPage,
    performSearch,
    handleSearch,
  }
}
