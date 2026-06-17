/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

interface AccountBalance {
  id: number
  patron_id: number
  balance: number
  total_deposited: number
  total_spent: number
  is_active: boolean
  low_balance_threshold: number
  auto_reload_enabled: boolean
  last_deposit_at: string | null
  last_charge_at: string | null
  created_at: string
}

interface Transaction {
  id: number
  account_id: number
  transaction_type: 'deposit' | 'charge' | 'refund' | 'adjustment'
  status: string
  amount: number
  balance_before: number
  balance_after: number
  payment_method: string | null
  description: string
  reference_type: string | null
  reference_id: number | null
  receipt_number: string | null
  notes: string | null
  created_at: string
}

interface TransactionListResponse {
  items: Transaction[]
  total: number
  page: number
  per_page: number
}

export type { AccountBalance, Transaction }

export function usePatronAccount() {
  const [account, setAccount] = useState<AccountBalance | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [totalTransactions, setTotalTransactions] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchBalance = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.get(`${API_BASE}/patron/account`)
      // The API serializes Decimal money fields as strings; coerce to numbers so
      // the AccountBalance (number) type is honest and consumers can call numeric
      // methods like .toFixed() without crashing.
      setAccount(data ? {
        ...data,
        balance: Number(data.balance ?? 0) || 0,
        total_deposited: Number(data.total_deposited ?? 0) || 0,
        total_spent: Number(data.total_spent ?? 0) || 0,
        low_balance_threshold: Number(data.low_balance_threshold ?? 0) || 0,
      } : null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load account')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchTransactions = useCallback(async (page = 1, perPage = 20) => {
    try {
      const data: TransactionListResponse = await api.get(
        `${API_BASE}/patron/account/transactions?page=${page}&per_page=${perPage}`
      )
      setTransactions(data.items)
      setTotalTransactions(data.total)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions')
    }
  }, [])

  const addFunds = useCallback(async (amount: number, paymentMethod: string, notes?: string) => {
    const data = await api.post(`${API_BASE}/patron/account/deposit`, {
      amount,
      payment_method: paymentMethod,
      notes,
    })
    await fetchBalance()
    return data
  }, [fetchBalance])

  return {
    account, transactions, totalTransactions, loading, error,
    fetchBalance, fetchTransactions, addFunds,
  }
}