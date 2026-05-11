/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useEquipmentLoans } from './useEquipmentLoans'

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300',
  returned: 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70',
  overdue: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300',
  lost: 'bg-status-danger-200 dark:bg-status-danger-900/30 text-status-danger-900 dark:text-status-danger-300',
}

export function MyLoans() {
  const { loans, fetchLoans, returnEquipment } = useEquipmentLoans()

  useEffect(() => { fetchLoans() }, [fetchLoans])

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>My Equipment Loans</CardTitle></CardHeader>
      <CardContent>
        {loans.length === 0 ? (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">No active loans</p>
        ) : (
          <div className="space-y-3">
            {loans.map((loan) => {
              const dueDate = new Date(loan.due_date)
              const now = new Date()
              const daysLeft = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
              const isOverdue = loan.is_overdue || daysLeft < 0
              const isDueSoon = !isOverdue && daysLeft <= 2

              return (
                <div key={loan.id} className="p-3 border border-lsc-border dark:border-earth-700 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-lsc-dark dark:text-lsc-cream">{loan.equipment_name}</div>
                      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        Checked out: {new Date(loan.checked_out_at).toLocaleDateString()}
                      </div>
                      <div className={`text-sm ${isOverdue ? 'text-status-danger-600 dark:text-status-danger-400 font-medium' : isDueSoon ? 'text-status-warning-600 dark:text-status-warning-400' : 'text-lsc-dark/70 dark:text-lsc-cream/70'}`}>
                        Due: {dueDate.toLocaleDateString()}
                        {isOverdue && ' (OVERDUE)'}
                        {isDueSoon && !isOverdue && ` (${daysLeft} day${daysLeft !== 1 ? 's' : ''} left)`}
                      </div>
                      {loan.returned_at && (
                        <div className="text-sm text-earth-600 dark:text-earth-400">Returned: {new Date(loan.returned_at).toLocaleDateString()}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[loan.status] || 'bg-earth-100 dark:bg-earth-700'}`}>
                        {loan.status}
                      </span>
                      {loan.status === 'active' && (
                        <button onClick={() => returnEquipment(loan.id)} className="px-2 py-1 border border-lsc-border dark:border-earth-700 text-lsc-rose dark:text-lsc-rose-light text-xs rounded hover:bg-earth-50 dark:hover:bg-earth-800/20">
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
