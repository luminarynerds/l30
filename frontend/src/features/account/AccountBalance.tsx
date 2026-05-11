/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePatronAccount } from './usePatronAccount'

export function AccountBalance() {
  const { account, loading, error, fetchBalance } = usePatronAccount()

  useEffect(() => {
    fetchBalance()
  }, [fetchBalance])

  if (loading) return <div className="motion-safe:animate-pulse h-24 bg-earth-100 dark:bg-earth-800 rounded-lg" />
  if (error) return <div className="text-status-danger-600 dark:text-status-danger-400 p-4">{error}</div>
  if (!account) return null

  const isLowBalance = account.balance <= account.low_balance_threshold

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Account Balance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-2 text-lsc-dark dark:text-lsc-cream">
          ${account.balance.toFixed(2)}
        </div>
        {isLowBalance && (
          <div className="text-sm text-status-warning-600 dark:text-status-warning-400 font-medium mb-2">
            Low balance - consider adding funds
          </div>
        )}
        <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
          <div>Total deposited: ${account.total_deposited.toFixed(2)}</div>
          <div>Total spent: ${account.total_spent.toFixed(2)}</div>
        </div>
      </CardContent>
    </Card>
  )
}
