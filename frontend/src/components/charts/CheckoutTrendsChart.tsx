import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface TrendDataPoint {
  date: string
  checkouts: number
}

interface CheckoutTrendsChartProps {
  data: TrendDataPoint[]
  formatDate: (dateStr: string) => string
}

export default function CheckoutTrendsChart({ data, formatDate }: CheckoutTrendsChartProps): React.ReactElement {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          stroke="#8B7B6A"
          fontSize={12}
        />
        <YAxis stroke="#8B7B6A" fontSize={12} />
        <Tooltip
          labelFormatter={(v) => formatDate(v as string)}
          contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #F0EDE8", borderRadius: "8px" }}
        />
        <Line
          type="monotone"
          dataKey="checkouts"
          stroke="#4A6B5D"
          strokeWidth={2}
          dot={{ fill: "#4A6B5D", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
