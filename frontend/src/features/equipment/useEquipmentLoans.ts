/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import api from '@/lib/api-client'
import { logger } from '@/utils/logger'
import { API_BASE } from '@/api/types'

interface EquipmentItem {
  id: number
  name: string
  description: string | null
  equipment_type: string
  status: string
  condition: string
  barcode: string
  location: string | null
  image_url: string | null
  max_checkout_days: number
  requires_agreement: boolean
}

interface EquipmentLoan {
  id: number
  equipment_id: number
  equipment_name: string
  checked_out_at: string
  due_date: string
  returned_at: string | null
  status: string
  is_overdue: boolean
}

export type { EquipmentItem, EquipmentLoan }

export function useEquipmentLoans() {
  const [equipment, setEquipment] = useState<EquipmentItem[]>([])
  const [loans, setLoans] = useState<EquipmentLoan[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchEquipment = useCallback(async (type?: string) => {
    setLoading(true)
    try {
      let url = `${API_BASE}/equipment?available_only=true`
      if (type) url += `&equipment_type=${type}`
      const data = await api.get(url)
      setEquipment(data.items || [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load equipment')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchLoans = useCallback(async () => {
    try {
      const data = await api.get(`${API_BASE}/equipment/checkouts/mine`)
      setLoans(data.items || data || [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load loans')
    }
  }, [])

  const checkoutEquipment = useCallback(async (equipmentId: number) => {
    try {
      const result = await api.post(`${API_BASE}/equipment/checkouts`, { equipment_id: equipmentId })
      await fetchLoans()
      return result
    } catch (error) {
      logger.error('Failed to checkout equipment:', error)
      throw error
    }
  }, [fetchLoans])

  const returnEquipment = useCallback(async (loanId: number) => {
    try {
      await api.post(`${API_BASE}/equipment/checkouts/${loanId}/return`, {})
      await fetchLoans()
    } catch (error) {
      logger.error('Failed to return equipment:', error)
      throw error
    }
  }, [fetchLoans])

  return { equipment, loans, loading, error, fetchEquipment, fetchLoans, checkoutEquipment, returnEquipment }
}