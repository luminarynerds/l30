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
          <p className="text-gray-500 text-center py-4">No transactions yet</p>
        ) : (
          <div className="space-y-2">
            {transactions.map((txn) => (
              <div key={txn.id} className="flex justify-between items-center p-3 border rounded-lg">
                <div>
                  <div className="font-medium">{txn.description}</div>
                  <div className="text-sm text-gray-500">
                    {new Date(txn.created_at).toLocaleDateString()} - {txn.receipt_number || ''}
                  </div>
                </div>
                <div className={`font-bold ${
                  txn.transaction_type === 'charge' ? 'text-red-600' : 'text-green-600'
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
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-3 py-1">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
