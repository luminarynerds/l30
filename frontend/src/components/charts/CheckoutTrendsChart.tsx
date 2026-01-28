import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"

interface TrendDataPoint {
  date: string
  checkouts: number
  checkouts_previous?: number
  checkouts_previous_year?: number
}

interface CheckoutTrendsChartProps {
  data: TrendDataPoint[]
  formatDate: (dateStr: string) => string
  onDataPointClick?: (date: string) => void
  comparisonMode?: "none" | "previous_period" | "previous_year"
}

export default function CheckoutTrendsChart({
  data,
  formatDate,
  onDataPointClick,
  comparisonMode = "none"
}: CheckoutTrendsChartProps): React.ReactElement {
  const handleClick = (data: unknown) => {
    if (onDataPointClick && data && typeof data === 'object' && 'activePayload' in data) {
      const payload = data.activePayload as Array<{ payload: { date: string } }>
      if (payload && payload[0] && payload[0].payload) {
        onDataPointClick(payload[0].payload.date)
      }
    }
  }

  const CustomTooltip = ({ active, payload, label }: {
    active?: boolean
    payload?: Array<{ value: number; name: string; color: string }>
    label?: string
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-3 shadow-lg">
          <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            {label ? formatDate(label) : ""}
          </p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{entry.name}:</span>
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{entry.value}</span>
            </div>
          ))}
          {onDataPointClick && (
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2 italic">
              Click for details
            </p>
          )}
        </div>
      )
    }
    return null
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data}
        onClick={handleClick}
        style={{ cursor: onDataPointClick ? 'pointer' : 'default' }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          stroke="#8B7B6A"
          fontSize={12}
        />
        <YAxis stroke="#8B7B6A" fontSize={12} />
        <Tooltip content={<CustomTooltip />} />
        {comparisonMode !== "none" && <Legend />}

        {/* Current period data */}
        <Line
          type="monotone"
          dataKey="checkouts"
          name="Current Period"
          stroke="#4A6B5D"
          strokeWidth={2}
          dot={{ fill: "#4A6B5D", strokeWidth: 2, r: 4 }}
          activeDot={{ r: 6, cursor: onDataPointClick ? 'pointer' : 'default' }}
        />

        {/* Previous period comparison */}
        {comparisonMode === "previous_period" && (
          <Line
            type="monotone"
            dataKey="checkouts_previous"
            name="Previous Period"
            stroke="#D97706"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ fill: "#D97706", strokeWidth: 2, r: 3 }}
          />
        )}

        {/* Year-over-year comparison */}
        {comparisonMode === "previous_year" && (
          <Line
            type="monotone"
            dataKey="checkouts_previous_year"
            name="Previous Year"
            stroke="#7C3AED"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ fill: "#7C3AED", strokeWidth: 2, r: 3 }}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  )
}
