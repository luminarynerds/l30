import React, { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useEquipmentLoans } from './useEquipmentLoans'

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  returned: 'bg-gray-100 text-gray-600',
  overdue: 'bg-red-100 text-red-800',
  lost: 'bg-red-200 text-red-900',
}

export function MyLoans() {
  const { loans, fetchLoans, returnEquipment } = useEquipmentLoans()

  useEffect(() => { fetchLoans() }, [fetchLoans])

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>My Equipment Loans</CardTitle></CardHeader>
      <CardContent>
        {loans.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No active loans</p>
        ) : (
          <div className="space-y-3">
            {loans.map((loan) => {
              const dueDate = new Date(loan.due_date)
              const now = new Date()
              const daysLeft = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
              const isOverdue = loan.is_overdue || daysLeft < 0
              const isDueSoon = !isOverdue && daysLeft <= 2

              return (
                <div key={loan.id} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium">{loan.equipment_name}</div>
                      <div className="text-sm text-gray-500">
                        Checked out: {new Date(loan.checked_out_at).toLocaleDateString()}
                      </div>
                      <div className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : isDueSoon ? 'text-yellow-600' : 'text-gray-500'}`}>
                        Due: {dueDate.toLocaleDateString()}
                        {isOverdue && ' (OVERDUE)'}
                        {isDueSoon && !isOverdue && ` (${daysLeft} day${daysLeft !== 1 ? 's' : ''} left)`}
                      </div>
                      {loan.returned_at && (
                        <div className="text-sm text-gray-400">Returned: {new Date(loan.returned_at).toLocaleDateString()}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[loan.status] || 'bg-gray-100'}`}>
                        {loan.status}
                      </span>
                      {loan.status === 'active' && (
                        <button onClick={() => returnEquipment(loan.id)} className="px-2 py-1 border text-blue-600 text-xs rounded hover:bg-blue-50">
                          Return
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
