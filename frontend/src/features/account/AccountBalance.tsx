import React, { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePatronAccount } from './usePatronAccount'

export function AccountBalance() {
  const { account, loading, error, fetchBalance } = usePatronAccount()

  useEffect(() => {
    fetchBalance()
  }, [fetchBalance])

  if (loading) return <div className="animate-pulse h-24 bg-gray-100 rounded-lg" />
  if (error) return <div className="text-red-600 p-4">{error}</div>
  if (!account) return null

  const isLowBalance = account.balance <= account.low_balance_threshold

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Account Balance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-2">
          ${account.balance.toFixed(2)}
        </div>
        {isLowBalance && (
          <div className="text-sm text-amber-600 font-medium mb-2">
            Low balance - consider adding funds
          </div>
        )}
        <div className="text-sm text-gray-500 space-y-1">
          <div>Total deposited: ${account.total_deposited.toFixed(2)}</div>
          <div>Total spent: ${account.total_spent.toFixed(2)}</div>
        </div>
      </CardContent>
    </Card>
  )
}
