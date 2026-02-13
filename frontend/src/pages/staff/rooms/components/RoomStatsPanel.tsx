import { Loader2, TrendingUp, Activity, AlertTriangle } from "lucide-react"

interface UtilizationReport {
  room_id: number
  room_name: string
  total_reservations: number
  total_hours_booked: number
  utilization_rate: number
  no_show_rate: number
}

interface PopularTimesReport {
  peak_hour: number | null
  peak_day: string | null
  day_of_week: Record<string, number>
}

interface NoShowReport {
  total_reservations: number
  no_show_count: number
  no_show_rate: number
  repeat_no_show_patrons: Array<{
    name: string
    email: string
    no_show_count: number
  }>
}

interface RoomStatsPanelProps {
  tab: "utilization" | "popular-times" | "no-shows"
  utilizationReport: UtilizationReport[] | undefined
  utilizationLoading: boolean
  popularTimesReport: PopularTimesReport | null | undefined
  noShowReport: NoShowReport | null | undefined
}

export function RoomStatsPanel({
  tab,
  utilizationReport,
  utilizationLoading,
  popularTimesReport,
  noShowReport,
}: RoomStatsPanelProps) {
  if (tab === "utilization") {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-lsc-orange" />
          Room Utilization
        </h3>

        {utilizationLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
          </div>
        ) : utilizationReport && utilizationReport.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/70 border-b border-lsc-border dark:border-earth-700">
                  <th className="py-2 font-medium">Room</th>
                  <th className="py-2 font-medium text-right">Reservations</th>
                  <th className="py-2 font-medium text-right">Hours Used</th>
                  <th className="py-2 font-medium text-right">Utilization</th>
                  <th className="py-2 font-medium text-right">No-Show Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {utilizationReport.map((report) => (
                  <tr key={report.room_id}>
                    <td className="py-3 text-lsc-dark dark:text-lsc-cream">{report.room_name}</td>
                    <td className="py-3 text-right text-lsc-dark dark:text-lsc-cream">{report.total_reservations}</td>
                    <td className="py-3 text-right text-lsc-dark dark:text-lsc-cream">{report.total_hours_booked.toFixed(1)}h</td>
                    <td className="py-3 text-right">
                      <span className={`font-medium ${
                        report.utilization_rate > 70 ? "text-green-600" :
                        report.utilization_rate > 40 ? "text-yellow-600" :
                        "text-red-600"
                      }`}>
                        {report.utilization_rate.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                      {report.no_show_rate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
            No utilization data available for the selected period
          </p>
        )}
      </div>
    )
  }

  if (tab === "popular-times" && popularTimesReport) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-lsc-orange" />
          Popular Booking Times
        </h3>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Peak Hour</p>
              <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                {popularTimesReport.peak_hour ? `${popularTimesReport.peak_hour}:00` : "N/A"}
              </p>
            </div>
            <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Busiest Day</p>
              <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                {popularTimesReport.peak_day || "N/A"}
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
              Bookings by Day
            </p>
            <div className="space-y-2">
              {Object.entries(popularTimesReport.day_of_week || {}).map(([day, count]) => (
                <div key={day} className="flex items-center gap-2">
                  <span className="w-24 text-sm text-lsc-dark dark:text-lsc-cream">{day}</span>
                  <div className="flex-1 h-4 bg-lsc-cream dark:bg-earth-700 rounded overflow-hidden">
                    <div
                      className="h-full bg-lsc-orange"
                      style={{
                        width: `${Math.min(100, (count / Math.max(...Object.values(popularTimesReport.day_of_week || {}))) * 100)}%`
                      }}
                    />
                  </div>
                  <span className="w-8 text-right text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (tab === "no-shows" && noShowReport) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-orange-500" />
          No-Show Analysis
        </h3>

        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              {noShowReport.total_reservations}
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Reservations</p>
          </div>
          <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">
              {noShowReport.no_show_count}
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Shows</p>
          </div>
          <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-red-600 dark:text-red-400">
              {noShowReport.no_show_rate.toFixed(1)}%
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Show Rate</p>
          </div>
        </div>

        {noShowReport.repeat_no_show_patrons && noShowReport.repeat_no_show_patrons.length > 0 && (
          <div>
            <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Repeat No-Show Patrons
            </h4>
            <div className="space-y-2">
              {noShowReport.repeat_no_show_patrons.slice(0, 5).map((patron, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">{patron.name}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{patron.email}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded text-sm font-medium">
                    {patron.no_show_count} no-shows
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  return null
}
