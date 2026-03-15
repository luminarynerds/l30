import { fetchApi, isApiError } from '@/lib/api-client'
import type { CatalogItem } from '@/api/domains/catalog/catalog-api'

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
  is_public?: boolean
  privacy_status?: string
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
  try {
    return await fetchApi<Favorite[]>('/favorites', { token })
  } catch {
    return []
  }
}

export async function addFavorite(token: string, catalogItemId: number): Promise<Favorite> {
  try {
    return await fetchApi<Favorite>('/favorites', {
      method: 'POST',
      token,
      body: { catalog_item_id: catalogItemId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to add favorite')
    }
    throw error
  }
}

export async function removeFavorite(token: string, catalogItemId: number): Promise<void> {
  try {
    await fetchApi<void>(`/favorites/${catalogItemId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to remove favorite')
    }
    throw error
  }
}

// Reading Lists
export async function getMyLists(token: string): Promise<ReadingList[]> {
  try {
    return await fetchApi<ReadingList[]>('/lists', { token })
  } catch {
    return []
  }
}

export async function createList(token: string, name: string, description?: string): Promise<ReadingList> {
  try {
    return await fetchApi<ReadingList>('/lists', {
      method: 'POST',
      token,
      body: { name, description: description || null },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create list')
    }
    throw error
  }
}

export async function getList(token: string, listId: number): Promise<ReadingListWithItems> {
  try {
    return await fetchApi<ReadingListWithItems>(`/lists/${listId}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'List not found')
    }
    throw error
  }
}

export async function deleteList(token: string, listId: number): Promise<void> {
  try {
    await fetchApi<void>(`/lists/${listId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete list')
    }
    throw error
  }
}

export async function addToList(token: string, listId: number, catalogItemId: number): Promise<ListItem> {
  try {
    return await fetchApi<ListItem>(`/lists/${listId}/items`, {
      method: 'POST',
      token,
      body: { catalog_item_id: catalogItemId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to add to list')
    }
    throw error
  }
}

export async function removeFromList(token: string, listId: number, catalogItemId: number): Promise<void> {
  try {
    await fetchApi<void>(`/lists/${listId}/items/${catalogItemId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to remove from list')
    }
    throw error
  }
}

// Reading List Privacy Management
export async function updateListPrivacy(
  token: string,
  listId: number,
  isPublic: boolean
): Promise<ReadingList> {
  try {
    return await fetchApi<ReadingList>(`/lists/${listId}`, {
      method: 'PATCH',
      token,
      body: { is_public: isPublic },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update list privacy')
    }
    throw error
  }
}
