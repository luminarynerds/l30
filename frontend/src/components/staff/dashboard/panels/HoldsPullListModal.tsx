/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { Printer, BookOpen, AlertCircle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/contexts/AuthContext'
import { getHoldsPullList, PullListItem } from '@/api/staff-api/circulation'

interface Props {
  isOpen: boolean
  onClose: () => void
}
export default function HoldsPullListModal({ isOpen, onClose }: Props) {
  const { token } = useAuth()
  const [items, setItems] = useState<PullListItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || !token) return
    setLoading(true)
    setError(null)
    getHoldsPullList(token)
      .then(setItems)
      .catch(() => setError('Failed to load pull list'))
      .finally(() => setLoading(false))
  }, [isOpen, token])

  const formatDate = (iso: string | null) => {
    if (!iso) return '--'
    return new Date(iso).toLocaleDateString()
  }

  return (
    <>
      <style>{`
        @media print {
          body > *:not(.pull-list-print) { display: none !important; }
          .pull-list-print { position: static !important; }
          .pull-list-print .no-print { display: none !important; }
          .pull-list-print table { font-size: 11pt; }
        }
      `}</style>
      <Modal isOpen={isOpen} onClose={onClose} title="Holds Pull List" size="2xl">
        <div className="pull-list-print">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <BookOpen className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light motion-safe:animate-breathe" />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 py-8 justify-center text-status-danger-600 dark:text-status-danger-400">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            <p className="text-center py-8 text-lsc-dark/60 dark:text-lsc-cream/60">
              No holds to pull right now.
            </p>
          )}
          {!loading && !error && items.length > 0 && (
            <>
              <div className="flex items-center justify-between mb-4 no-print">
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                  {items.length} hold{items.length !== 1 ? 's' : ''} to pull
                </p>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-lsc-rose text-white hover:bg-lsc-rose/90 motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] transition-all"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <th className="py-2 pr-3 font-medium">Call Number</th>
                      <th className="py-2 pr-3 font-medium">Title</th>
                      <th className="py-2 pr-3 font-medium">Author</th>
                      <th className="py-2 pr-3 font-medium">Patron</th>
                      <th className="py-2 pr-3 font-medium">Expires</th>
                      <th className="py-2 font-medium">Location</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(item => (
                      <tr
                        key={item.id}
                        className="border-b border-lsc-border/50 dark:border-earth-700/50 text-lsc-dark dark:text-lsc-cream"
                      >
                        <td className="py-2 pr-3 font-mono text-xs">{item.call_number || '--'}</td>
                        <td className="py-2 pr-3">{item.title}</td>
                        <td className="py-2 pr-3">{item.author || '--'}</td>
                        <td className="py-2 pr-3">{item.patron_initials}</td>
                        <td className="py-2 pr-3">{formatDate(item.expires_at)}</td>
                        <td className="py-2">{item.pickup_location || '--'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  )
}
