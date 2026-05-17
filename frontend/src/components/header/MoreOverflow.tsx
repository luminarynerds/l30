/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * MoreOverflow — measure-based "more" overflow for desktop nav groups.
 *
 * Before: Layout.tsx used a CSS-only `xl:hidden` / `hidden xl:flex` split.
 * That worked at the breakpoint Tailwind picked but silently clipped items
 * for any localized label that pushed the row over (parent had
 * `overflow-hidden`). It also forced an arbitrary "lg = collapse all"
 * binary instead of degrading item-by-item.
 *
 * Now: we render every group, measure each child, and move whatever does
 * not fit into a "More" NavDropdown. ResizeObserver drives updates; an old
 * Safari fallback splits at the previous 1280px breakpoint.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MoreHorizontal } from 'lucide-react'

import NavDropdown from '../NavDropdown'
import type { NavGroup } from './navConfig'

interface MoreOverflowProps {
  items: NavGroup[]
  renderItem: (group: NavGroup) => ReactNode
  moreLabel: string
  isActive: (path: string, exact?: boolean) => boolean
}

const SAFE_RIGHT_PADDING = 8

function useMinWidth(query: string): boolean {
  const get = () =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : true
  const [matches, setMatches] = useState<boolean>(get)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(query)
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches)
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
    mq.addListener(handler)
    return () => mq.removeListener(handler)
  }, [query])
  return matches
}

export default function MoreOverflow({
  items,
  renderItem,
  moreLabel,
  isActive,
}: MoreOverflowProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const moreSlotRef = useRef<HTMLDivElement>(null)
  const hasResizeObserver = typeof window !== 'undefined' && typeof window.ResizeObserver !== 'undefined'
  const isXl = useMinWidth('(min-width: 1280px)')

  // visibleCount = number of items rendered inline; the rest go into More.
  const [visibleCount, setVisibleCount] = useState<number>(items.length)

  const measure = () => {
    const container = containerRef.current
    const measureRow = measureRef.current
    if (!container || !measureRow) return
    const available = container.clientWidth - SAFE_RIGHT_PADDING
    // jsdom and unsized containers report clientWidth=0; treat as "render all
    // inline" so tests that assert DOM presence (rather than visibility) still
    // find every group. Real browsers always produce a positive width here.
    if (available <= 0) {
      if (visibleCount !== items.length) setVisibleCount(items.length)
      return
    }
    const moreWidth = moreSlotRef.current?.offsetWidth ?? 0
    const children = Array.from(measureRow.children) as HTMLElement[]

    // First pass: do all items fit without a "More" trigger?
    const total = children.reduce((sum, el) => sum + el.offsetWidth, 0)
    if (total <= available) {
      if (visibleCount !== items.length) setVisibleCount(items.length)
      return
    }

    // Second pass: budget assumes "More" is shown.
    const budget = available - moreWidth
    let used = 0
    let count = 0
    for (const el of children) {
      const w = el.offsetWidth
      if (used + w <= budget) {
        used += w
        count += 1
      } else {
        break
      }
    }
    if (count !== visibleCount) setVisibleCount(count)
  }

  // rAF-debounced measure: coalesces back-to-back ResizeObserver callbacks.
  const rafRef = useRef<number | null>(null)
  const scheduleMeasure = () => {
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      measure()
    })
  }

  useLayoutEffect(() => {
    if (!hasResizeObserver) return
    measure()
    const ro = new ResizeObserver(scheduleMeasure)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => {
      ro.disconnect()
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasResizeObserver, items.length])

  // Fallback when ResizeObserver is unavailable: keep prior breakpoint behavior.
  // At >= xl, render everything inline; below, collapse everything into More.
  const effectiveVisibleCount = hasResizeObserver ? visibleCount : isXl ? items.length : 0

  const inline = items.slice(0, effectiveVisibleCount)
  const overflow = items.slice(effectiveVisibleCount)

  // Aggregate overflow groups' sections into a single mega-menu under "More".
  const overflowSections = useMemo(
    () => overflow.flatMap(g => g.sections),
    [overflow]
  )

  return (
    <div ref={containerRef} className="relative flex items-center gap-1 xl:gap-1.5 flex-1 min-w-0">
      {/* Off-screen measurement row: renders every group so we can read widths. */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="absolute -top-[9999px] left-0 flex items-center gap-1 xl:gap-1.5 pointer-events-none"
      >
        {items.map(group => (
          <div key={`measure-${group.key}`}>{renderItem(group)}</div>
        ))}
        <div ref={moreSlotRef}>
          <NavDropdown
            label={moreLabel}
            icon={MoreHorizontal}
            sections={[]}
            isActive={isActive}
            align="left"
          />
        </div>
      </div>

      {/* Visible row */}
      {inline.map(group => (
        <span key={group.key}>{renderItem(group)}</span>
      ))}
      {overflow.length > 0 && (
        <NavDropdown
          label={moreLabel}
          icon={MoreHorizontal}
          sections={overflowSections}
          isActive={isActive}
          align="left"
        />
      )}
    </div>
  )
}
