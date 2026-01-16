import { API_BASE } from './types'

// ==================== Lifecycle Types ====================

export type LifecycleEventType =
  | 'ordered' | 'received'
  | 'cataloging_started' | 'cataloged'
  | 'copy_created' | 'shelved'
  | 'checked_out' | 'returned' | 'renewed' | 'hold_placed' | 'hold_filled'
  | 'condition_changed' | 'damaged' | 'repaired'
  | 'inventoried' | 'missing' | 'found'
  | 'marked_for_weeding' | 'weeding_approved' | 'weeding_rejected' | 'weeded' | 'disposed'
  | 'location_changed' | 'transferred'
  | 'note_added' | 'other'

export interface LifecycleEvent {
  id: number
  item_copy_id: number
  event_type: LifecycleEventType
  description: string | null
  metadata: Record<string, any>
  performed_by_id: number | null
  related_checkout_id: number | null
  related_po_id: number | null
  related_audit_id: number | null
  related_weeding_id: number | null
  created_at: string
  performed_by_name: string | null
  performed_by_email: string | null
  item_copy_barcode: string | null
  item_title: string | null
  item_author: string | null
}

export interface LifecycleTimeline {
  item_copy_id: number
  item_copy_barcode: string | null
  item_title: string | null
  item_author: string | null
  events: LifecycleEvent[]
  total_events: number
}

// ==================== Lifecycle Functions ====================

export async function getItemCopyLifecycle(token: string, copyId: number): Promise<LifecycleTimeline> {
  const res = await fetch(`${API_BASE}/lifecycle/item-copy/${copyId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch lifecycle' }))
    throw new Error(err.detail || 'Failed to fetch lifecycle')
  }
  return res.json()
}

export async function getCatalogItemLifecycle(token: string, itemId: number): Promise<LifecycleTimeline[]> {
  const res = await fetch(`${API_BASE}/lifecycle/item/${itemId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch lifecycle' }))
    throw new Error(err.detail || 'Failed to fetch lifecycle')
  }
  return res.json()
}
