/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from "react"
import { Loader2 } from "lucide-react"
import { useChartColors } from "../../hooks/useChartColors"

export interface HeatmapGridProps {
  data: { row: string; col: string; value: number }[]
  rowLabels: string[]
  colLabels: string[]
  colorScale?: "green" | "blue" | "orange"
  title?: string
  isLoading?: boolean
}

const SCALES = {
  green: { light: [232, 245, 233], dark: [27, 94, 32] },
  blue: { light: [227, 242, 253], dark: [13, 71, 161] },
  orange: { light: [255, 243, 224], dark: [158, 90, 45] },
} as const

function interpolateColor(
  from: readonly number[],
  to: readonly number[],
  t: number,
): string {
  const r = Math.round(from[0]! + (to[0]! - from[0]!) * t)
  const g = Math.round(from[1]! + (to[1]! - from[1]!) * t)
  const b = Math.round(from[2]! + (to[2]! - from[2]!) * t)
  return `rgb(${r}, ${g}, ${b})`
}

function textColor(t: number, isDark: boolean): string {
  if (isDark) return t > 0.5 ? "rgba(0,0,0,0.87)" : "rgba(255,255,255,0.87)"
  return t > 0.5 ? "#fff" : "#2C241B"
}

export function HeatmapGrid({
  data,
  rowLabels,
  colLabels,
  colorScale = "orange",
  title,
  isLoading = false,
}: HeatmapGridProps) {
  const { isDark } = useChartColors()

  const { lookup, max } = useMemo(() => {
    const map = new Map<string, number>()
    let mx = 0
    for (const d of data) {
      map.set(`${d.row}::${d.col}`, d.value)
      if (d.value > mx) mx = d.value
    }
    return { lookup: map, max: mx }
  }, [data])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-lsc-dark/70 dark:text-lsc-cream/70">
        No heatmap data available
      </div>
    )
  }

  const scale = SCALES[colorScale]

  return (
    <div
      className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-4 border border-lsc-border dark:border-earth-700"
      role="table"
      aria-label={title ?? "Heatmap"}
    >
      {title && (
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          {title}
        </h3>
      )}
      <div className="overflow-x-auto">
        <div
          className="grid gap-px"
          style={{
            gridTemplateColumns: `minmax(80px, auto) repeat(${colLabels.length}, minmax(40px, 1fr))`,
          }}
        >
          {/* header row */}
          <div role="columnheader" className="sr-only">Row</div>
          {colLabels.map((col) => (
            <div
              key={col}
              role="columnheader"
              className="text-xs font-medium text-center py-1 text-lsc-dark/70 dark:text-lsc-cream/70 truncate"
            >
              {col}
            </div>
          ))}

          {/* data rows */}
          {rowLabels.map((row) => (
            <div key={row} className="contents" role="row">
              <div
                role="rowheader"
                className="text-xs font-medium py-2 pr-2 text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center"
              >
                {row}
              </div>
              {colLabels.map((col) => {
                const val = lookup.get(`${row}::${col}`) ?? 0
                const t = max > 0 ? val / max : 0
                const bg = interpolateColor(scale.light, scale.dark, t)
                return (
                  <div
                    key={col}
                    role="cell"
                    aria-label={`${row}, ${col}: ${val}`}
                    className="text-xs text-center py-2 rounded-sm font-medium transition-colors"
                    style={{
                      backgroundColor: bg,
                      color: textColor(t, isDark),
                    }}
                  >
                    {val}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default HeatmapGrid
