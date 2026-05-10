/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from "react"
import { Loader2 } from "lucide-react"
import { useChartColors, getColor } from "../../hooks/useChartColors"

export interface TreemapChartProps {
  data: { label: string; value: number; color?: string }[]
  title?: string
  isLoading?: boolean
}

interface LayoutRect {
  label: string
  value: number
  color: string
  x: number
  y: number
  w: number
  h: number
  pct: number
}

/** Simple slice-and-dice treemap layout using percentage coordinates */
function layoutTreemap(
  items: { label: string; value: number; color: string }[],
  total: number,
): LayoutRect[] {
  if (items.length === 0 || total <= 0) return []

  const sorted = [...items].sort((a, b) => b.value - a.value)
  const rects: LayoutRect[] = []
  let x = 0, y = 0, w = 100, h = 100, remaining = total

  for (const item of sorted) {
    const frac = item.value / remaining
    const pct = (item.value / total) * 100

    if (w >= h) {
      const itemW = w * frac
      rects.push({ ...item, x, y, w: itemW, h, pct })
      x += itemW
      w -= itemW
    } else {
      const itemH = h * frac
      rects.push({ ...item, x, y, w, h: itemH, pct })
      y += itemH
      h -= itemH
    }
    remaining -= item.value
  }
  return rects
}

export function TreemapChart({ data, title, isLoading = false }: TreemapChartProps) {
  const chartColors = useChartColors()

  const { rects, total } = useMemo(() => {
    const colored = data.map((d, i) => ({
      ...d,
      color: d.color ?? getColor(chartColors.primary, i),
    }))
    const tot = colored.reduce((s, d) => s + d.value, 0)
    return { rects: layoutTreemap(colored, tot), total: tot }
  }, [data, chartColors.primary])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (data.length === 0 || total === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-lsc-dark/70 dark:text-lsc-cream/70">
        No treemap data available
      </div>
    )
  }

  return (
    <div
      className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-4 border border-lsc-border dark:border-earth-700"
      role="figure"
      aria-label={title ?? "Treemap"}
    >
      {title && (
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          {title}
        </h3>
      )}
      <div className="relative w-full" style={{ paddingBottom: "60%" }}>
        <div className="absolute inset-0">
          {rects.map((r) => (
            <div
              key={r.label}
              className="absolute overflow-hidden rounded-sm border border-black/10 dark:border-white/10 flex items-center justify-center p-1 transition-opacity hover:opacity-90"
              style={{
                left: `${r.x}%`,
                top: `${r.y}%`,
                width: `${r.w}%`,
                height: `${r.h}%`,
                backgroundColor: r.color,
              }}
              role="img"
              aria-label={`${r.label}: ${r.value.toLocaleString()} (${r.pct.toFixed(1)}%)`}
            >
              {r.w > 12 && r.h > 15 && (
                <div className="text-center min-w-0">
                  <div className="text-xs font-semibold text-white drop-shadow-sm truncate">
                    {r.label}
                  </div>
                  {r.w > 18 && r.h > 25 && (
                    <div className="text-[10px] text-white/80 drop-shadow-sm">
                      {r.pct.toFixed(1)}%
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-3" aria-label="Treemap legend">
        {rects.slice(0, 10).map((r) => (
          <div key={r.label} className="flex items-center gap-1.5 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            <span
              className="inline-block w-3 h-3 rounded-sm flex-shrink-0"
              style={{ backgroundColor: r.color }}
              aria-hidden="true"
            />
            <span className="truncate max-w-[120px]">{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TreemapChart
