/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo, useCallback, type KeyboardEvent } from "react"
import { Loader2, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react"
import { formatNumber, formatCurrency } from "./analytics-utils"

export interface PivotColumn {
  key: string
  label: string
  sortable?: boolean
  format?: "number" | "currency" | "percent"
}

export interface DataPivotTableProps {
  data: Record<string, unknown>[]
  columns: PivotColumn[]
  groupBy?: string
  title?: string
  isLoading?: boolean
}

type SortDir = "asc" | "desc" | null

function fmtCell(value: unknown, format?: PivotColumn["format"]): string {
  if (value == null) return "\u2014"
  if (typeof value === "number") {
    if (format === "currency") return formatCurrency(value)
    if (format === "number") return formatNumber(value)
    if (format === "percent") return `${value.toFixed(1)}%`
  }
  return String(value)
}

function cmp(a: unknown, b: unknown, dir: "asc" | "desc"): number {
  const mult = dir === "asc" ? 1 : -1
  if (typeof a === "number" && typeof b === "number") return (a - b) * mult
  return String(a ?? "").localeCompare(String(b ?? "")) * mult
}

function SortIcon({ dir }: { dir: SortDir }) {
  if (dir === "asc") return <ChevronUp className="w-3.5 h-3.5 inline-block ml-1" aria-hidden="true" />
  if (dir === "desc") return <ChevronDown className="w-3.5 h-3.5 inline-block ml-1" aria-hidden="true" />
  return <ChevronsUpDown className="w-3.5 h-3.5 inline-block ml-1 opacity-40" aria-hidden="true" />
}

const activateOnKey = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn() }
}

export function DataPivotTable({ data, columns, groupBy, title, isLoading = false }: DataPivotTableProps) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const handleSort = useCallback((key: string) => {
    setSortKey((prev) => {
      if (prev !== key) { setSortDir("asc"); return key }
      setSortDir((d) => { if (d === "desc") { setSortKey(null); return null } return d === "asc" ? "desc" : "asc" })
      return prev
    })
  }, [])

  const toggle = useCallback((g: string) => {
    setCollapsed((s) => { const n = new Set(s); if (n.has(g)) n.delete(g); else n.add(g); return n })
  }, [])

  const sorted = useMemo(() => {
    if (!sortKey || !sortDir) return data
    return [...data].sort((a, b) => cmp(a[sortKey], b[sortKey], sortDir))
  }, [data, sortKey, sortDir])

  const groups = useMemo(() => {
    if (!groupBy) return null
    const m = new Map<string, Record<string, unknown>[]>()
    for (const row of sorted) {
      const k = String(row[groupBy] ?? "Other")
      ;(m.get(k) ?? (m.set(k, []), m.get(k)!)).push(row)
    }
    return m
  }, [sorted, groupBy])

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" /></div>
  }
  if (data.length === 0) {
    return <div className="flex items-center justify-center h-64 text-lsc-dark/70 dark:text-lsc-cream/70">No table data available</div>
  }

  const cols = columns.filter((c) => c.key !== groupBy)
  const rowCls = "border-t border-lsc-border/50 dark:border-earth-700/50 hover:bg-lsc-cream/30 dark:hover:bg-earth-900/30 transition-colors"
  const cellCls = "px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream"

  const dataRow = (row: Record<string, unknown>, i: number) => (
    <tr key={i} className={rowCls}>
      {cols.map((c) => <td key={c.key} className={cellCls}>{fmtCell(row[c.key], c.format)}</td>)}
    </tr>
  )

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700">
      {title && <div className="px-4 pt-4 pb-2"><h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h3></div>}
      <div className="overflow-x-auto">
        <table className="w-full" aria-label={title ?? "Data table"}>
          <thead className="bg-lsc-cream/40 dark:bg-earth-900/40">
            <tr>
              {cols.map((col) => {
                const active = sortKey === col.key
                const sortable = col.sortable !== false
                return (
                  <th key={col.key} scope="col"
                    className={`px-3 py-2 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-nowrap ${sortable ? "cursor-pointer select-none hover:text-lsc-dark dark:hover:text-lsc-cream" : ""}`}
                    onClick={sortable ? () => handleSort(col.key) : undefined}
                    onKeyDown={sortable ? activateOnKey(() => handleSort(col.key)) : undefined}
                    tabIndex={sortable ? 0 : undefined}
                    aria-sort={active && sortDir ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  >
                    {col.label}{sortable && <SortIcon dir={active ? sortDir : null} />}
                  </th>
                )
              })}
            </tr>
          </thead>
          {groups
            ? Array.from(groups.entries()).map(([g, rows]) => (
                <tbody key={g}>
                  <tr className="bg-lsc-cream/60 dark:bg-earth-900/60 cursor-pointer" onClick={() => toggle(g)} onKeyDown={activateOnKey(() => toggle(g))} tabIndex={0} role="button" aria-expanded={!collapsed.has(g)} aria-label={`${g}, ${rows.length} items`}>
                    <td colSpan={cols.length} className="px-3 py-2 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {collapsed.has(g) ? <ChevronDown className="w-4 h-4 inline mr-1" aria-hidden="true" /> : <ChevronUp className="w-4 h-4 inline mr-1" aria-hidden="true" />}
                      {g} ({rows.length})
                    </td>
                  </tr>
                  {!collapsed.has(g) && rows.map(dataRow)}
                </tbody>
              ))
            : <tbody>{sorted.map(dataRow)}</tbody>}
        </table>
      </div>
    </div>
  )
}

export default DataPivotTable
