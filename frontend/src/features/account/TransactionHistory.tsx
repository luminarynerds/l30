import React, { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePatronAccount } from './usePatronAccount'

export function TransactionHistory() {
  const { transactions, totalTransactions, fetchTransactions } = usePatronAccount()
  const [page, setPage] = useState(1)
  const perPage = 20

  useEffect(() => {
    fetchTransactions(page, perPage)
  }, [fetchTransactions, page])

  const totalPages = Math.ceil(totalTransactions / perPage)

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="text-earth-600 dark:text-earth-300 text-center py-4">No transactions yet</p>
        ) : (
          <div className="space-y-2">
            {transactions.map((txn) => (
              <div key={txn.id} className="flex justify-between items-center p-3 border border-earth-200 dark:border-earth-700 rounded-lg">
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">{txn.description}</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">
                    {new Date(txn.created_at).toLocaleDateString()} - {txn.receipt_number || ''}
                  </div>
                </div>
                <div className={`font-bold ${
                  txn.transaction_type === 'charge' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                }`}>
                  {txn.transaction_type === 'charge' ? '-' : '+'}${txn.amount.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 border border-earth-200 dark:border-earth-700 rounded disabled:opacity-50 text-earth-700 dark:text-earth-200"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-earth-700 dark:text-earth-200">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 border border-earth-200 dark:border-earth-700 rounded disabled:opacity-50 text-earth-700 dark:text-earth-200"
            >
              Next
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
