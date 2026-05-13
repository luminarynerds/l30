/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { Bot, Clock } from 'lucide-react'
import { AdminShell } from '../components/shells/AdminShell'
import api from '@/lib/api-client'
import { Link } from 'react-router-dom'

interface AgentTicket {
  public_id: string
  summary: string
  category: string
  severity: string
  destination: string
  status: string
  reporter_name: string | null
  created_at: string | null
}

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-900 dark:text-status-warning-200',
  in_progress: 'bg-status-info-100 dark:bg-status-info-900/30 text-status-info-900 dark:text-status-info-200',
  resolved: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-900 dark:text-status-success-200',
  closed: 'bg-earth-100 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream',
}

const SEVERITY_COLORS: Record<string, string> = {
  high: 'bg-status-error-100 dark:bg-status-error-900/30 text-status-error-900 dark:text-status-error-200',
  medium: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-900 dark:text-status-warning-200',
  low: 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80',
}

export default function AiSupportTicketsPage() {
  const [tickets, setTickets] = useState<AgentTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    fetchTickets()
  }, [statusFilter])

  const fetchTickets = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '50' })
      if (statusFilter) params.set('status_filter', statusFilter)
      const data = await api.get<{ items: AgentTicket[]; total: number }>(
        `/support-agent/tickets?${params}`
      )
      setTickets(data.items)
      setTotal(data.total)
    } catch {
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminShell
      title="AI Support Tickets"
      subtitle="Tickets created when staff escalate from the AI support agent"
      icon={<Bot className="w-6 h-6" />}
      actions={
        <Link
          to="/staff/support"
          className="px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition text-sm font-medium"
        >
          Open Support Agent
        </Link>
      }
    >
      <div className="flex items-center gap-4 mb-6">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-earth-100 text-sm"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {total} ticket{total !== 1 ? 's' : ''}
        </span>
      </div>

      {loading ? (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
          Loading tickets...
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg p-12 text-center">
          <Bot className="w-12 h-12 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/30" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No AI support tickets yet. Tickets are created when staff escalate from a conversation with the support agent.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <div
              key={ticket.public_id}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow p-5 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                    {ticket.summary}
                  </h3>
                  <div className="flex items-center gap-3 mt-2 text-sm text-lsc-dark/60 dark:text-lsc-cream/60 flex-wrap">
                    <span className="font-mono text-xs">{ticket.public_id}</span>
                    {ticket.reporter_name && <span>{ticket.reporter_name}</span>}
                    <span>{ticket.category}</span>
                    <span>
                      → {ticket.destination === 'l30_support' ? 'L30 Support' : 'Library Team'}
                    </span>
                    {ticket.created_at && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${STATUS_COLORS[ticket.status] || STATUS_COLORS.open}`}
                  >
                    {ticket.status.replace('_', ' ')}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${SEVERITY_COLORS[ticket.severity] || SEVERITY_COLORS.low}`}
                  >
                    {ticket.severity}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  )
}
