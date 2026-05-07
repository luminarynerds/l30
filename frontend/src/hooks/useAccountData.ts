/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * Custom hook for managing user account data and library interactions
 */
import { useState, useCallback } from 'react'
import {
  getMyCheckouts,
  getMyHolds,
  getMyHistory,
  getMyFinesSummary,
  renewCheckout,
  cancelHold,
  getMyFavorites,
  removeFavorite,
  getMyLists,
  getList,
  createList,
  deleteList,
  removeFromList,
  Checkout,
  Hold,
  FinesSummary,
  Favorite,
  ReadingList,
  ReadingListWithItems,
} from '../api/api'
import toast from 'react-hot-toast'

export function useCheckouts(token: string | null) {
  const [checkouts, setCheckouts] = useState<Checkout[]>([])
  const [loading, setLoading] = useState(false)
  const [renewingId, setRenewingId] = useState<number | null>(null)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getMyCheckouts(token)
      setCheckouts(data)
    } catch (_err) {
      toast.error('Unable to load your checkouts. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const renew = useCallback(async (checkoutId: number): Promise<Checkout | null> => {
    if (!token) return null
    setRenewingId(checkoutId)
    try {
      const renewedCheckout = await renewCheckout(token, checkoutId)
      // Don't show toast here - let the caller decide
      await fetch()
      return renewedCheckout
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "We couldn't renew that item. It may have a hold on it, or check with the library.")
      return null
    } finally {
      setRenewingId(null)
    }
  }, [token, fetch])

  return { checkouts, loading, renewingId, fetch, renew }
}

export function useHolds(token: string | null) {
  const [holds, setHolds] = useState<Hold[]>([])
  const [loading, setLoading] = useState(false)
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getMyHolds(token)
      setHolds(data)
    } catch (_err) {
      toast.error('Unable to load your holds. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const cancel = useCallback(async (holdId: number) => {
    if (!token) return
    setCancellingId(holdId)
    try {
      await cancelHold(token, holdId)
      toast.success('Hold cancelled')
      await fetch()
    } catch (_err) {
      toast.error('Unable to cancel this hold. Please try again or contact the library for help.')
    } finally {
      setCancellingId(null)
    }
  }, [token, fetch])

  return { holds, loading, cancellingId, fetch, cancel }
}

export function useHistory(token: string | null) {
  const [history, setHistory] = useState<Checkout[]>([])
  const [loading, setLoading] = useState(false)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getMyHistory(token)
      setHistory(data)
    } catch (_err) {
      toast.error('Unable to load your reading history. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  return { history, loading, fetch }
}

export function useFavorites(token: string | null) {
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [loading, setLoading] = useState(false)
  const [removingId, setRemovingId] = useState<number | null>(null)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getMyFavorites(token)
      setFavorites(data)
    } catch (_err) {
      toast.error('Unable to load your favorites. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const remove = useCallback(async (catalogItemId: number) => {
    if (!token) return
    setRemovingId(catalogItemId)
    try {
      await removeFavorite(token, catalogItemId)
      toast.success('Removed from favorites')
      await fetch()
    } catch (_err) {
      toast.error('Unable to remove from favorites. Please try again in a moment.')
    } finally {
      setRemovingId(null)
    }
  }, [token, fetch])

  return { favorites, loading, removingId, fetch, remove }
}

export function useReadingLists(token: string | null) {
  const [lists, setLists] = useState<ReadingList[]>([])
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getMyLists(token)
      setLists(data)
    } catch (_err) {
      toast.error('Unable to load your reading lists. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const create = useCallback(async (name: string, description?: string) => {
    if (!token) return null
    setCreating(true)
    try {
      const newList = await createList(token, name, description)
      toast.success('List created successfully')
      await fetch()
      return newList
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "We couldn't create that list. Please try again.")
      return null
    } finally {
      setCreating(false)
    }
  }, [token, fetch])

  const delete_ = useCallback(async (listId: number) => {
    if (!token) return
    setDeletingId(listId)
    try {
      await deleteList(token, listId)
      toast.success('List deleted')
      await fetch()
    } catch (_err) {
      toast.error("We couldn't delete that list. Please try again.")
    } finally {
      setDeletingId(null)
    }
  }, [token, fetch])

  const get = useCallback(async (listId: number): Promise<ReadingListWithItems | null> => {
    if (!token) return null
    try {
      return await getList(token, listId)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "We couldn't load that list right now. Please try again in a moment.")
      return null
    }
  }, [token])

  const removeItem = useCallback(async (listId: number, catalogItemId: number): Promise<boolean> => {
    if (!token) return false
    try {
      await removeFromList(token, listId, catalogItemId)
      toast.success('Item removed from list')
      return true
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "We couldn't remove that item. Please try again.")
      return false
    }
  }, [token])

  return { lists, loading, creating, deletingId, fetch, create, delete: delete_, get, removeItem }
}

export function useFinesSummary(token: string | null) {
  const [finesSummary, setFinesSummary] = useState<FinesSummary>({
    total_outstanding: 0,
    total_paid: 0,
    outstanding_count: 0,
    paid_count: 0,
  })

  const fetch = useCallback(async () => {
    if (!token) return
    try {
      const data = await getMyFinesSummary(token)
      setFinesSummary(data)
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
    }
  }, [token])

  return { finesSummary, fetch }
}
