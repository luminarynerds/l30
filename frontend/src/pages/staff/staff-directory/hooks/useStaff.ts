/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Hook for managing staff listing and details
 */

import { useState, useCallback } from 'react'
import {
  listStaff,
  getStaffMember,
  type StaffMember,
  type StaffListResult,
} from '@/api/staff-api'
import toast from 'react-hot-toast'
import { clean } from '@/lib/utils'

interface UseStaffReturn {
  staffList: StaffMember[]
  isLoadingList: boolean
  selectedStaff: StaffMember | null
  isLoadingDetail: boolean
  totalStaff: number
  currentPage: number
  perPage: number
  searchQuery: string
  setSearchQuery: (query: string) => void
  loadStaff: (page?: number) => Promise<void>
  selectStaff: (staff: StaffMember) => Promise<void>
  setSelectedStaff: (staff: StaffMember | null) => void
}

export function useStaff(token: string | null): UseStaffReturn {
  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [isLoadingList, setIsLoadingList] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [totalStaff, setTotalStaff] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const perPage = 20

  const loadStaff = useCallback(
    async (page = 1) => {
      if (!token) return
      setIsLoadingList(true)
      try {
        const result: StaffListResult = await listStaff(token, page, perPage, clean({
          search: searchQuery || undefined,
        }))
        setStaffList(result.staff)
        setTotalStaff(result.total)
        setCurrentPage(page)
      } catch {
        toast.error('Failed to load staff list')
      } finally {
        setIsLoadingList(false)
      }
    },
    [token, searchQuery]
  )

  const selectStaff = useCallback(
    async (staff: StaffMember) => {
      if (!token) return
      setIsLoadingDetail(true)
      try {
        const detail = await getStaffMember(token, staff.id)
        setSelectedStaff(detail)
      } catch {
        toast.error('Failed to load staff details')
      } finally {
        setIsLoadingDetail(false)
      }
    },
    [token]
  )

  return {
    staffList,
    isLoadingList,
    selectedStaff,
    isLoadingDetail,
    totalStaff,
    currentPage,
    perPage,
    searchQuery,
    setSearchQuery,
    loadStaff,
    selectStaff,
    setSelectedStaff,
  }
}
