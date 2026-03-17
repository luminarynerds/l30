/**
 * Virtualized List Component
 *
 * Efficiently renders large lists by only rendering visible items.
 * Uses intersection observer for smooth scrolling performance.
 *
 * Ideal for:
 * - Patron lists
 * - Catalog search results
 * - Circulation history
 * - Event listings
 *
 * Example usage:
 * ```tsx
 * <VirtualizedList
 *   items={patrons}
 *   itemHeight={80}
 *   renderItem={(patron) => <PatronCard patron={patron} />}
 *   getItemKey={(patron) => patron.id}
 * />
 * ```
 */

import React, { useEffect, useRef, useState, useCallback } from 'react'

interface VirtualizedListProps<T> {
  items: T[]
  itemHeight: number
  renderItem: (item: T, index: number) => React.ReactNode
  getItemKey: (item: T, index: number) => string | number
  containerHeight?: number
  bufferSize?: number
  className?: string
  onVisibleRangeChange?: (startIndex: number, endIndex: number) => void
}

/**
 * VirtualizedList Component
 *
 * Performance characteristics:
 * - O(1) render time regardless of list size
 * - Only renders visible + buffer items
 * - Smooth scrolling with IntersectionObserver
 */
export const VirtualizedList = React.memo(
  <T,>({
    items,
    itemHeight,
    renderItem,
    getItemKey,
    containerHeight = 600,
    bufferSize = 5,
    className = '',
    onVisibleRangeChange,
  }: VirtualizedListProps<T>) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const [scrollTop, setScrollTop] = useState(0)
    const [_containerWidth, setContainerWidth] = useState(0)

    // Calculate visible range
    const visibleCount = Math.ceil(containerHeight / itemHeight)
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferSize)
    const endIndex = Math.min(items.length, startIndex + visibleCount + bufferSize * 2)

    // Update visible range callback
    useEffect(() => {
      onVisibleRangeChange?.(startIndex, endIndex)
    }, [startIndex, endIndex, onVisibleRangeChange])

    // Handle scroll
    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget
      setScrollTop(target.scrollTop)
    }, [])

    // Handle container resize
    useEffect(() => {
      if (!containerRef.current) return

      const resizeObserver = new ResizeObserver(() => {
        setContainerWidth(containerRef.current?.offsetWidth || 0)
      })

      resizeObserver.observe(containerRef.current)
      return () => resizeObserver.disconnect()
    }, [])

    // Total height of all items
    const totalHeight = items.length * itemHeight
    const offsetY = startIndex * itemHeight

    // Visible items
    const visibleItems = items.slice(startIndex, endIndex)

    return (
      <div
        ref={containerRef}
        className={`overflow-y-auto ${className}`}
        style={{ height: `${containerHeight}px` }}
        onScroll={handleScroll}
      >
        {/* Top spacer */}
        <div style={{ height: `${offsetY}px`, pointerEvents: 'none' }} />

        {/* Visible items */}
        <div role="list" className="w-full">
          {visibleItems.map((item, i) => (
            <div
              key={getItemKey(item, startIndex + i)}
              role="listitem"
              style={{ height: `${itemHeight}px`, overflow: 'hidden' }}
              className="w-full"
            >
              {renderItem(item, startIndex + i)}
            </div>
          ))}
        </div>

        {/* Bottom spacer */}
        <div
          style={{
            height: `${Math.max(0, totalHeight - offsetY - visibleItems.length * itemHeight)}px`,
            pointerEvents: 'none',
          }}
        />
      </div>
    )
  }
) as <T,>(props: VirtualizedListProps<T>) => React.ReactElement

;(VirtualizedList as { displayName?: string }).displayName = 'VirtualizedList'

/**
 * Example: Patron List with Virtualization
 */

interface Patron {
  id: number | string
  name: string
  email: string
}

export const VirtualizedPatronList = React.memo(
  ({ patrons, onSelectPatron }: { patrons: Patron[]; onSelectPatron: (p: Patron) => void }) => (
    <VirtualizedList
      items={patrons}
      itemHeight={80}
      containerHeight={600}
      renderItem={(patron) => (
        <button
          onClick={() => onSelectPatron(patron)}
          className="w-full p-4 border-b hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 text-left"
        >
          <div className="font-semibold">{patron.name}</div>
          <div className="text-sm text-earth-600 dark:text-earth-300">{patron.email}</div>
        </button>
      )}
      getItemKey={(patron) => patron.id}
    />
  )
)

VirtualizedPatronList.displayName = 'VirtualizedPatronList'

export default VirtualizedList
