import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback, useMemo } from "react"
import { API_BASE } from '@/api/types';
import {
  AlertTriangle,
  Mail,
  Ban,
  DollarSign,
  Loader2,
  RefreshCw,
  Filter,
  X,
  CheckCircle2,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface AtRiskPatron {
  id: number
  email: string
  name: string
  fine_amount: number
  overdue_items: number
  days_overdue: number
  risk_level: "high" | "medium" | "low"
  reason: string
}

interface BulkActionResult {
  success: number
  failed: number
  errors: string[]
}

interface AtRiskPatronsPanelProps {
  onRefresh?: () => void
  autoRefresh?: boolean
  refreshInterval?: number
}

const riskColors = {
  high: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700",
  medium: "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700",
  low: "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700",
}

const riskBadgeColors = {
  high: "bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-200",
  medium: "bg-orange-100 dark:bg-orange-900/40 text-orange-800 dark:text-orange-200",
  low: "bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-200",
}

export default function AtRiskPatronsPanel({
  onRefresh,
  autoRefresh = false,
  refreshInterval = 5 * 60 * 1000,
}: AtRiskPatronsPanelProps) {
  const { t } = useTranslation()
  const [patrons, setPatrons] = useState<AtRiskPatron[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterLevel, setFilterLevel] = useState<"all" | "high" | "medium" | "low">("all")
  const [selectedPatrons, setSelectedPatrons] = useState<Set<number>>(new Set())
  const [isProcessing, setIsProcessing] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  // Fetch at-risk patrons
  const fetchAtRiskPatrons = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/reports/at-risk-patrons`)
      if (!response.ok) throw new Error("Failed to fetch at-risk patrons")
      const data = await response.json()
      setPatrons(Array.isArray(data) ? data : (Array.isArray(data?.patrons) ? data.patrons : []))
      onRefresh?.()
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('components.staff.atRiskPatronsPanel.failedToLoadAtRisk'))
      // Mock data for demonstration
      setPatrons([
        {
          id: 1,
          email: "john.doe@example.com",
          name: "John Doe",
          fine_amount: 45.50,
          overdue_items: 3,
          days_overdue: 15,
          risk_level: "high",
          reason: "Multiple overdue items and unpaid fines",
        },
        {
          id: 2,
          email: "jane.smith@example.com",
          name: "Jane Smith",
          fine_amount: 12.75,
          overdue_items: 1,
          days_overdue: 8,
          risk_level: "medium",
          reason: "One overdue item",
        },
        {
          id: 3,
          email: "bob.wilson@example.com",
          name: "Bob Wilson",
          fine_amount: 0,
          overdue_items: 2,
          days_overdue: 3,
          risk_level: "low",
          reason: "Recently overdue",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }, [onRefresh])

  // Initial fetch
  useEffect(() => {
    fetchAtRiskPatrons()
  }, [fetchAtRiskPatrons])

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return
    const interval = setInterval(() => {
      fetchAtRiskPatrons()
    }, refreshInterval)
    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, fetchAtRiskPatrons])

  // Filter patrons
  const filteredPatrons = useMemo(() => {
    return patrons.filter((p) => filterLevel === "all" || p.risk_level === filterLevel)
  }, [patrons, filterLevel])

  // Handle patron selection
  const togglePatron = (id: number) => {
    const newSelected = new Set(selectedPatrons)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedPatrons(newSelected)
  }

  // Select all filtered patrons
  const selectAll = () => {
    if (selectedPatrons.size === filteredPatrons.length) {
      setSelectedPatrons(new Set())
    } else {
      setSelectedPatrons(new Set(filteredPatrons.map((p) => p.id)))
    }
  }

  // Bulk send notices
  const sendNotices = async () => {
    if (selectedPatrons.size === 0) {
      toast.error(t('components.staff.atRiskPatronsPanel.pleaseSelectPatronsFirst'))
      return
    }

    setIsProcessing(true)
    try {
      const response = await fetch(`${API_BASE}/patrons/bulk/send-notice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patron_ids: Array.from(selectedPatrons),
          notice_type: "overdue",
        }),
      })
      if (!response.ok) throw new Error("Failed to send notices")
      const result = await response.json()
      toast.success(`Sent notices to ${result.success} patrons`)
      setSelectedPatrons(new Set())
      await fetchAtRiskPatrons()
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('components.staff.atRiskPatronsPanel.failedToSendNotices'))
    } finally {
      setIsProcessing(false)
    }
  }

  // Bulk waive fines
  const waiveFines = async () => {
    if (selectedPatrons.size === 0) {
      toast.error(t('components.staff.atRiskPatronsPanel.pleaseSelectPatronsFirst2'))
      return
    }

    if (!confirm(`Waive fines for ${selectedPatrons.size} patrons?`)) return

    setIsProcessing(true)
    try {
      const response = await fetch(`${API_BASE}/fines/bulk/waive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patron_ids: Array.from(selectedPatrons),
          reason: "Staff decision - outreach initiative",
        }),
      })
      if (!response.ok) throw new Error("Failed to waive fines")
      const result = await response.json()
      toast.success(
        `Waived fines for ${result.success} patrons ($${result.total_waived.toFixed(2)})`
      )
      setSelectedPatrons(new Set())
      await fetchAtRiskPatrons()
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('components.staff.atRiskPatronsPanel.failedToWaiveFines'))
    } finally {
      setIsProcessing(false)
    }
  }

  if (isLoading && patrons.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
      </div>
    )
  }

  return (
    <div className="space-y-6 bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
            At-Risk Patrons
          </h2>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
            {filteredPatrons.length} patron{filteredPatrons.length !== 1 ? "s" : ""} need attention
          </p>
        </div>
        <button
          onClick={() => fetchAtRiskPatrons()}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 px-3 py-2 text-sm text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-lg transition-colors"
        >
          <Filter className="w-4 h-4" />
          Filters
        </button>

        {showFilters && (
          <div className="flex gap-2 p-3 rounded-lg bg-brand-cream/30 dark:bg-brand-surface/20">
            {["all", "high", "medium", "low"].map((level) => (
              <button
                key={level}
                onClick={() => setFilterLevel(level as any)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  filterLevel === level
                    ? "bg-brand-accent text-white"
                    : "bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream hover:bg-brand-accent/20"
                }`}
              >
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedPatrons.size > 0 && (
        <div className="p-4 rounded-lg bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-600">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-earth-900 dark:text-earth-200">
              {selectedPatrons.size} patron{selectedPatrons.size !== 1 ? "s" : ""} selected
            </p>
            <div className="flex gap-2">
              <button
                onClick={sendNotices}
                disabled={isProcessing}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <Mail className="w-4 h-4" />
                Send Notices
              </button>
              <button
                onClick={waiveFines}
                disabled={isProcessing}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Waive Fines
              </button>
              <button
                onClick={() => setSelectedPatrons(new Set())}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-earth-400 hover:bg-earth-500 text-white rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Select All */}
      <div className="flex items-center gap-2 py-2 border-b border-brand-border dark:border-earth-700">
        <input
          type="checkbox"
          checked={selectedPatrons.size > 0 && selectedPatrons.size === filteredPatrons.length}
          onChange={selectAll}
          className="w-4 h-4 rounded"
        />
        <label className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
          Select all ({filteredPatrons.length})
        </label>
      </div>

      {/* Patrons List */}
      <div className="space-y-3 max-h-[600px] overflow-y-auto">
        {filteredPatrons.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-brand-dark/70 dark:text-brand-cream/70">
              No patrons match the selected filter
            </p>
          </div>
        ) : (
          filteredPatrons.map((patron) => (
            <div
              key={patron.id}
              className={`p-4 rounded-lg border transition-colors ${riskColors[patron.risk_level]}`}
            >
              <div className="flex items-start gap-4">
                <input
                  type="checkbox"
                  checked={selectedPatrons.has(patron.id)}
                  onChange={() => togglePatron(patron.id)}
                  className="w-4 h-4 mt-1 rounded"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-brand-dark dark:text-brand-cream">
                        {patron.name}
                      </p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {patron.email}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${riskBadgeColors[patron.risk_level]}`}
                    >
                      {patron.risk_level.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm mt-3">
                    <div>
                      <p className="text-brand-dark/70 dark:text-brand-cream/70">Overdue Items</p>
                      <p className="font-semibold text-brand-dark dark:text-brand-cream">
                        {patron.overdue_items}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/70 dark:text-brand-cream/70">Days Overdue</p>
                      <p className="font-semibold text-brand-dark dark:text-brand-cream">
                        {patron.days_overdue}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/70 dark:text-brand-cream/70">Fines Owed</p>
                      <p className="font-semibold text-brand-dark dark:text-brand-cream">
                        ${patron.fine_amount.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-2">
                    {patron.reason}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}