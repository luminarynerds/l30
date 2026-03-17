import { useState, useCallback } from "react"
import { getStatisticsSummary, StatisticsSummary } from "@/api/book-drop-api"
import toast from "react-hot-toast"

export interface StatsDateRange {
  start: string
  end: string
}

export function useBookDropStats() {
  const [statisticsSummary, setStatisticsSummary] = useState<StatisticsSummary | null>(null)
  const [statsDateRange, setStatsDateRange] = useState<StatsDateRange>({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] ?? '',
    end: new Date().toISOString().split("T")[0] ?? '',
  })
  const [isLoading, setIsLoading] = useState(false)

  // Fetch statistics
  const fetchStatistics = useCallback(async (token: string) => {
    setIsLoading(true)
    try {
      const summary = await getStatisticsSummary(token, statsDateRange.start, statsDateRange.end)
      setStatisticsSummary(summary)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to load statistics")
    } finally {
      setIsLoading(false)
    }
  }, [statsDateRange])

  return {
    // State
    statisticsSummary,
    statsDateRange,
    isLoading,
    // State setters
    setStatsDateRange,
    setStatisticsSummary,
    // Handlers
    fetchStatistics,
  }
}
