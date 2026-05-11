/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'

interface QuickAction {
  label: string
  description: string
  href: string
  color: string
}

const ACTIONS: QuickAction[] = [
  { label: 'Book a Computer', description: 'Reserve a station', href: '/computers', color: 'bg-status-success-50 text-status-success-700 border-status-success-200' },
  { label: 'Print a Document', description: 'Upload & print files', href: '/printing', color: 'bg-earth-50 text-lsc-rose border-lsc-border' },
  { label: 'Book a Room', description: 'Book a meeting room', href: '/rooms', color: 'bg-category-50 text-category-700 border-category-200' },
  { label: 'Add Funds', description: 'Top up your balance', href: '/account', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { label: 'Borrow Equipment', description: 'Check out devices', href: '/equipment', color: 'bg-status-warning-50 text-status-warning-700 border-status-warning-200' },
]

export function QuickActions() {
  return (
    <Card className="w-full">
      <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ACTIONS.map((action) => (
            <a
              key={action.label}
              href={action.href}
              className={`p-3 rounded-lg border text-center hover:shadow-md transition-shadow ${action.color}`}
            >
              <div className="font-medium text-sm">{action.label}</div>
              <div className="text-xs mt-1 opacity-75">{action.description}</div>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
