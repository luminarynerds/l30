import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { Book, CheckCircle, XCircle, Loader2, RefreshCw, Clock, User } from "lucide-react"
import toast from "react-hot-toast"

interface ReadingLog {
  id: number
  user_id: number
  minutes: number
  book_title: string | null
  book_author: string | null
  notes: string | null
  status: "pending" | "approved" | "rejected"
  reading_date: string
  created_at: string
}

interface ReadingStats {
  pending_reviews: number
  approved_minutes_this_month: number
  active_participants: number
}

export default function ReadingLogsReviewPage(): React.ReactElement {
  const { token, isAuthenticated, isLoading: authLoading } = useAuth()
  const [logs, setLogs] = useState<ReadingLog[]>([])
  const [stats, setStats] = useState<ReadingStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [reviewingId, setReviewingId] = useState<number | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [showRejectModal, setShowRejectModal] = useState<number | null>(null)

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [logsRes, statsRes] = await Promise.all([
        fetch("/api/v1/reading/pending", { headers }).then(r => {
          if (!r.ok) throw new Error('Failed to fetch pending logs');
          return r.json();
        }),
        fetch("/api/v1/reading/stats", { headers }).then(r => {
          if (!r.ok) throw new Error('Failed to fetch stats');
          return r.json();
        }),
      ])
      setLogs(logsRes)
      setStats(statsRes)
    } catch (_err) {
      console.error(_err)
      toast.error("Failed to load reading logs")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (isAuthenticated && token) fetchData()
  }, [isAuthenticated, token, fetchData])

  const handleReview = async (logId: number, approved: boolean, reason?: string) => {
    if (!token) return
    setReviewingId(logId)
    try {
      const res = await fetch(`/api/v1/reading/${logId}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          approved,
          rejection_reason: reason || null,
        }),
      })
      
      if (!res.ok) throw new Error("Failed to review")
      
      toast.success(approved ? "Reading log approved!" : "Reading log rejected")
      setShowRejectModal(null)
      setRejectionReason("")
      fetchData()
    } catch (_err) {
      toast.error("Failed to review reading log")
    } finally {
      setReviewingId(null)
    }
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated) return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="reports" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Read to Reduce Reviews
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Approve children's reading logs to reduce their overdue minutes
              </p>
            </div>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors"
            >
              <RefreshCw aria-hidden="true" className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-dark/30 rounded-2xl flex items-center justify-center">
                    <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Pending Reviews</p>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.pending_reviews}</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl flex items-center justify-center">
                    <Book aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Approved This Month</p>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.approved_minutes_this_month} min</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800/30 rounded-2xl flex items-center justify-center">
                    <User aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active Participants</p>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.active_participants}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Pending Logs */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                Pending Reading Logs
              </h2>
            </div>
            
            {logs.length > 0 ? (
              <div className="divide-y divide-lsc-border dark:divide-earth-700">
                {logs.map((log) => (
                  <div key={log.id} className="p-4 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {log.minutes} minutes
                          </span>
                          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            on {new Date(log.reading_date).toLocaleDateString()}
                          </span>
                        </div>
                        {log.book_title && (
                          <p className="text-lsc-dark dark:text-lsc-cream/80 flex items-center gap-1">
                            <Book className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                            {log.book_title}
                            {log.book_author && <span className="text-lsc-dark/70 dark:text-lsc-cream/70"> by {log.book_author}</span>}
                          </p>
                        )}
                        {log.notes && (
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1 italic">
                            "{log.notes}"
                          </p>
                        )}
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                          Submitted {new Date(log.created_at).toLocaleString()}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleReview(log.id, true)}
                          disabled={reviewingId === log.id}
                          className="p-2 bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-brown/30 dark:hover:bg-lsc-brown/50 text-lsc-orange dark:text-lsc-cream/70 rounded-2xl transition-colors disabled:opacity-50"
                          title="Approve"
                        >
                          {reviewingId === log.id ? (
                            <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                          ) : (
                            <CheckCircle aria-hidden="true" className="w-5 h-5" />
                          )}
                        </button>
                        <button
                          onClick={() => setShowRejectModal(log.id)}
                          disabled={reviewingId === log.id}
                          className="p-2 bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 rounded-2xl transition-colors disabled:opacity-50"
                          title="Reject"
                        >
                          <XCircle aria-hidden="true" className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                <CheckCircle aria-hidden="true" className="w-12 h-12 mx-auto mb-2 text-lsc-cream0" />
                <p className="font-medium">All caught up!</p>
                <p className="text-sm">No pending reading logs to review.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
              Reject Reading Log
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              Please provide a reason for rejection (optional but helpful):
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Please try to include what book you read next time!"
              rows={3}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 resize-none mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowRejectModal(null)
                  setRejectionReason("")
                }}
                className="px-4 py-2 text-lsc-dark/70 hover:bg-lsc-cream dark:text-lsc-cream/70 dark:hover:bg-lsc-brown rounded-2xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReview(showRejectModal, false, rejectionReason)}
                disabled={reviewingId === showRejectModal}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-2xl transition-colors disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
