/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { HELP, Row, VISIBLE_IN_DARK } from './fields'

interface RowListProps<T extends { id: string }> {
  items: T[]
  max: number
  nameOf: (item: T, index: number) => string
  addLabel: string
  fullNote: string
  removeLabel: string
  onAdd: () => void
  onRemove: (id: string) => void
  children: (item: T, index: number, removeButton: ReactNode) => ReactNode
}

/** Rows that can be added and removed, keeping keyboard focus near the change. */
export function RowList<T extends { id: string }>(props: RowListProps<T>) {
  const { items, max, nameOf, addLabel, fullNote, removeLabel, onAdd, onRemove, children } = props
  const rows = useRef<HTMLDivElement>(null)
  const footer = useRef<HTMLDivElement>(null)
  const moveFocusTo = useRef<'newRow' | 'addButton' | null>(null)

  useEffect(() => {
    if (moveFocusTo.current === 'newRow') rows.current?.lastElementChild?.querySelector('input')?.focus()
    if (moveFocusTo.current === 'addButton') footer.current?.querySelector('button')?.focus()
    moveFocusTo.current = null
  }, [items.length])

  return (
    <div className="space-y-5">
      <div ref={rows} className="space-y-5">
        {items.map((item, i) => (
          <Row key={item.id} name={nameOf(item, i)}>
            {children(
              item,
              i,
              <Button
              variant="ghost"
              size="sm"
              type="button"
              className="-ml-3 underline justify-self-start"
              aria-label={`${removeLabel} ${nameOf(item, i)}`}
              onClick={() => {
                moveFocusTo.current = 'addButton'
                onRemove(item.id)
              }}
            >
              {removeLabel}
            </Button>,
            )}
          </Row>
        ))}
      </div>
      <div ref={footer}>
        {items.length < max ? (
          <Button
            variant="secondary"
            size="sm"
            type="button"
            className={VISIBLE_IN_DARK}
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              moveFocusTo.current = 'newRow'
              onAdd()
            }}
          >
            {addLabel}
          </Button>
        ) : (
          <p className={HELP}>{fullNote}</p>
        )}
      </div>
    </div>
  )
}
