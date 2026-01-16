import { API_BASE } from './types'
import type { CatalogItem } from './catalog-api'

// ==================== Collections Types ====================

export interface Favorite {
  id: number
  catalog_item_id: number
  catalog_item: CatalogItem
  created_at: string
}

export interface ReadingList {
  id: number
  name: string
  description: string | null
  created_at: string
  item_count: number
}

export interface ListItem {
  id: number
  catalog_item_id: number
  catalog_item: CatalogItem
  added_at: string
}

export interface ReadingListWithItems extends ReadingList {
  items: ListItem[]
}

// ==================== Collections Functions ====================

// Favorites
export async function getMyFavorites(token: string): Promise<Favorite[]> {
  const res = await fetch(`${API_BASE}/favorites`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  return res.json()
}

export async function addFavorite(token: string, catalogItemId: number): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ catalog_item_id: catalogItemId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to add favorite' }))
    throw new Error(err.detail || 'Failed to add favorite')
  }
  return res.json()
}

export async function removeFavorite(token: string, catalogItemId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${catalogItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to remove favorite' }))
    throw new Error(err.detail || 'Failed to remove favorite')
  }
}

// Reading Lists
export async function getMyLists(token: string): Promise<ReadingList[]> {
  const res = await fetch(`${API_BASE}/lists`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  return res.json()
}

export async function createList(token: string, name: string, description?: string): Promise<ReadingList> {
  const res = await fetch(`${API_BASE}/lists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name, description: description || null }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create list' }))
    throw new Error(err.detail || 'Failed to create list')
  }
  return res.json()
}

export async function getList(token: string, listId: number): Promise<ReadingListWithItems> {
  const res = await fetch(`${API_BASE}/lists/${listId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'List not found' }))
    throw new Error(err.detail || 'List not found')
  }
  return res.json()
}

export async function deleteList(token: string, listId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/lists/${listId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete list' }))
    throw new Error(err.detail || 'Failed to delete list')
  }
}

export async function addToList(token: string, listId: number, catalogItemId: number): Promise<ListItem> {
  const res = await fetch(`${API_BASE}/lists/${listId}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ catalog_item_id: catalogItemId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to add to list' }))
    throw new Error(err.detail || 'Failed to add to list')
  }
  return res.json()
}

export async function removeFromList(token: string, listId: number, catalogItemId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/lists/${listId}/items/${catalogItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to remove from list' }))
    throw new Error(err.detail || 'Failed to remove from list')
  }
}
