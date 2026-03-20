import * as Sentry from "@sentry/browser"
import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { type CatalogItem } from '@/api/api'
import { API_BASE } from '@/api/types'

/**
 * Preferences for similar items display
 */
interface SimilarItemsPreferences {
  enabled: boolean
  count: 3 | 6 | 9
  strategy: 'subject' | 'author' | 'type' | 'mixed'
}

const DEFAULT_SIMILAR_ITEMS_PREFS: SimilarItemsPreferences = {
  enabled: true,
  count: 3,
  strategy: 'mixed',
}

/**
 * Hook for loading similar items and managing preferences
 * Handles fetching related catalog items based on user preferences
 */
export function useItemReviews(item: CatalogItem | undefined) {
  const [preferences, setPreferences] = useState<SimilarItemsPreferences>(getSimilarItemsPreferences)
  const [showSettings, setShowSettings] = useState(false)

  const { data: similarItems, isLoading } = useQuery({
    queryKey: ['similar-items', item?.id, item?.subjects, item?.author, item?.item_type, preferences.strategy, preferences.count],
    queryFn: async () => {
      if (!item) return { items: [] }

      // Try multiple strategies based on user preference
      const allSimilarItems: CatalogItem[] = []

      const fetchByParam = async (key: string, value: string) => {
        const params = new URLSearchParams()
        params.append(key, value)
        params.append('per_page', '10')

        try {
          const res = await fetch(`${API_BASE}/catalog?${params}`)
          if (res.ok) {
            const data = await res.json()
            return data.items
          }
        } catch (err: unknown) {
          Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
        }
        return []
      }

      // Apply strategy based on user preference
      if (preferences.strategy === 'subject' && item.subjects) {
        const subjects = item.subjects.split(',').map(s => s.trim()).filter(Boolean)
        for (const subject of subjects.slice(0, 3)) {
          const items = await fetchByParam('q', subject)
          allSimilarItems.push(...items)
        }
      } else if (preferences.strategy === 'author' && item.author) {
        const items = await fetchByParam('q', item.author)
        allSimilarItems.push(...items)
      } else if (preferences.strategy === 'type') {
        const items = await fetchByParam('item_type', item.item_type)
        allSimilarItems.push(...items)
      } else {
        // Mixed strategy (default)
        // Try subject first
        if (item.subjects) {
          const subjects = item.subjects.split(',').map(s => s.trim()).filter(Boolean)
          for (const subject of subjects.slice(0, 3)) {
            const items = await fetchByParam('q', subject)
            allSimilarItems.push(...items)
          }
        }

        // Then author if needed
        if (allSimilarItems.length < preferences.count && item.author) {
          const items = await fetchByParam('q', item.author)
          allSimilarItems.push(...items)
        }

        // Then type if still needed
        if (allSimilarItems.length < preferences.count) {
          const items = await fetchByParam('item_type', item.item_type)
          allSimilarItems.push(...items)
        }
      }

      // Remove duplicates by ID, then deduplicate by title (keep first format per title)
      const idUnique = Array.from(
        new Map(allSimilarItems.map(i => [i.id, i])).values()
      ).filter(i => i.id !== item.id)

      const seenTitles = new Set<string>()
      const uniqueItems = idUnique.filter(i => {
        const normalizedTitle = (i.title || '').toLowerCase().trim()
        if (seenTitles.has(normalizedTitle)) return false
        seenTitles.add(normalizedTitle)
        return true
      })

      // Return based on user's count preference
      return { items: uniqueItems.slice(0, preferences.count) }
    },
    enabled: preferences.enabled && !!(item?.subjects || item?.author || item?.item_type),
  })

  const { data: similarAvailableNow = [] } = useQuery({
    queryKey: ['similar-available-now', item?.id, item?.item_type, item?.subjects],
    queryFn: async () => {
      if (!item) return []

      const params = new URLSearchParams()
      params.set('status', 'available')
      params.set('per_page', '4')

      if (item.subjects) {
        const firstSubject = item.subjects.split(',').map((s) => s.trim()).find(Boolean)
        if (firstSubject) {
          params.set('q', firstSubject)
        }
      } else {
        params.set('item_type', item.item_type)
      }

      const res = await fetch(`${API_BASE}/catalog?${params.toString()}`)
      if (!res.ok) return []
      const data = await res.json()
      return (data.items || []).filter((candidate: CatalogItem) => candidate.id !== item.id).slice(0, 3)
    },
    enabled: !!item,
  })

  const handlePreferenceChange = useCallback((updates: Partial<SimilarItemsPreferences>) => {
    const newPrefs = { ...preferences, ...updates }
    setPreferences(newPrefs)
    saveSimilarItemsPreferences(newPrefs)
  }, [preferences])

  return {
    preferences,
    showSettings,
    setShowSettings,
    similarItems: similarItems?.items || [],
    isLoading,
    handlePreferenceChange,
    similarAvailableNow,
  }
}

function getSimilarItemsPreferences(): SimilarItemsPreferences {
  try {
    const stored = localStorage.getItem('similarItemsPreferences')
    if (stored) {
      return { ...DEFAULT_SIMILAR_ITEMS_PREFS, ...JSON.parse(stored) }
    }
  } catch (err: unknown) {
    Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
  }
  return DEFAULT_SIMILAR_ITEMS_PREFS
}

function saveSimilarItemsPreferences(prefs: SimilarItemsPreferences): void {
  try {
    localStorage.setItem('similarItemsPreferences', JSON.stringify(prefs))
  } catch (err: unknown) {
    Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
  }
}

export type { SimilarItemsPreferences }