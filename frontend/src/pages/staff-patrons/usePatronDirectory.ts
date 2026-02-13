import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import toast from "react-hot-toast"

import { searchPatrons, type Patron } from "../../api/api"
import { filterPatronsByStatus } from "./patronDirectoryUtils"
import type { StatusFilter } from "./types"

interface UsePatronDirectoryParams {
  token: string | null
  isAuthenticated: boolean
}

export function usePatronDirectory({ token, isAuthenticated }: UsePatronDirectoryParams) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSearching, setIsSearching] = useState(false)
  const [patrons, setPatrons] = useState<Patron[]>([])
  const [totalPatrons, setTotalPatrons] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 10

  const fetchPatrons = useCallback(async () => {
    if (!token) return

    setIsSearching(true)
    try {
      const result = await searchPatrons(token, searchQuery, currentPage)
      const statusFilteredPatrons = filterPatronsByStatus(result.patrons, statusFilter)

      setPatrons(statusFilteredPatrons)
      setTotalPatrons(result.total)
    } catch {
      toast.error("Failed to load patrons")
    } finally {
      setIsSearching(false)
    }
  }, [token, searchQuery, currentPage, statusFilter])

  useEffect(() => {
    if (token && isAuthenticated) {
      void fetchPatrons()
    }
  }, [token, isAuthenticated, fetchPatrons])

  const handleSearchSubmit = useCallback((e: FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    void fetchPatrons()
  }, [fetchPatrons])

  const updateStatusFilter = useCallback((nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus)
    setCurrentPage(1)
  }, [])

  const totalPages = useMemo(() => Math.ceil(totalPatrons / perPage), [totalPatrons])

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter: updateStatusFilter,
    isSearching,
    patrons,
    setPatrons,
    totalPatrons,
    currentPage,
    setCurrentPage,
    perPage,
    totalPages,
    fetchPatrons,
    handleSearchSubmit,
  }
}
