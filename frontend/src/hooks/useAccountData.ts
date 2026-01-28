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
  deleteList,
  Checkout,
  Hold,
  FinesSummary,
  Favorite,
  ReadingList,
} from '../services/api'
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
    } catch (err) {
      toast.error('Unable to load your checkouts. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const renew = useCallback(async (checkoutId: number) => {
    if (!token) return
    setRenewingId(checkoutId)
    try {
      await renewCheckout(token, checkoutId)
      toast.success('Item renewed successfully')
      await fetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to renew item')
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
    } catch (err) {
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
    } catch (err) {
      toast.error('Unable to cancel this hold. Please try again or contact the library at (613) 555-1234.')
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
    } catch (err) {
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
    } catch (err) {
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
    } catch (err) {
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
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getMyLists(token)
      setLists(data)
    } catch (err) {
      toast.error('Unable to load your reading lists. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const delete_ = useCallback(async (listId: number) => {
    if (!token) return
    setDeletingId(listId)
    try {
      await deleteList(token, listId)
      toast.success('List deleted')
      await fetch()
    } catch (err) {
      toast.error('Failed to delete list')
    } finally {
      setDeletingId(null)
    }
  }, [token, fetch])

  return { lists, loading, deletingId, fetch, delete: delete_ }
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
    } catch (err) {
      console.error('Failed to load fines:', err)
    }
  }, [token])

  return { finesSummary, fetch }
}
