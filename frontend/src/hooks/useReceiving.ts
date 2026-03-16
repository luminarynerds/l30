import * as Sentry from "@sentry/browser"
/**
 * useReceiving Hook
 *
 * Manages receiving workflow state with offline support.
 * Features:
 * - Optimistic UI updates
 * - localStorage persistence for draft receiving sessions
 * - Offline queue for sync when back online
 * - Audio/haptic feedback support
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { API_BASE as API_ROOT } from '@/api/types'

const STORAGE_KEY = 'lsc_receiving_draft'
const OFFLINE_QUEUE_KEY = 'lsc_receiving_offline_queue'
const API_BASE = `${API_ROOT}/acquisition`

// Types
export interface PurchaseOrderSummary {
  id: number
  po_number: string
  vendor_name: string | null
  fund_name: string | null
  status: string
  total_amount: number
  total_items: number
  expected_delivery: string | null
}

export interface POItemForReceiving {
  id: number
  title: string
  author: string | null
  isbn: string | null
  cover_url?: string | null
  quantity: number
  received_quantity: number
  unit_price: number
  notes: string | null
}

export interface PurchaseOrderDetail {
  id: number
  po_number: string
  vendor_id: number | null
  vendor_name: string | null
  fund_id: number | null
  fund_name: string | null
  status: string
  total_amount: number
  notes: string | null
  items: POItemForReceiving[]
  created_by_id: number
  expected_delivery: string | null
}

export interface ReceivingItem extends POItemForReceiving {
  pendingReceived: number // Local state before submission
  issues: ItemIssue[]
}

export interface ItemIssue {
  type: 'damaged' | 'wrong_item' | 'missing' | 'other'
  description: string
  photoData?: string // Base64 encoded photo
  timestamp: string
}

export interface ReceivingSession {
  poId: number
  poNumber: string
  vendorName: string | null
  items: ReceivingItem[]
  startedAt: string
  lastUpdatedAt: string
}

interface OfflineAction {
  id: string
  type: 'receive'
  payload: {
    poId: number
    items: Array<{ item_id: number; received_quantity: number }>
  }
  timestamp: string
}

export function useReceiving() {
  const { token } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [orders, setOrders] = useState<PurchaseOrderSummary[]>([])
  const [currentSession, setCurrentSession] = useState<ReceivingSession | null>(null)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [isSyncing, setIsSyncing] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Initialize audio for feedback
  useEffect(() => {
    audioRef.current = new Audio()
  }, [])

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      syncOfflineQueue()
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Load draft session from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const session = JSON.parse(saved) as ReceivingSession
        setCurrentSession(session)
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [])

  // Save session to localStorage on changes
  useEffect(() => {
    if (currentSession) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...currentSession,
        lastUpdatedAt: new Date().toISOString()
      }))
    }
  }, [currentSession])

  // Play success sound
  const playSuccessSound = useCallback(() => {
    if (audioRef.current) {
      // Use a simple beep (Web Audio API)
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.frequency.value = 800
        oscillator.type = 'sine'
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)

        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.1)
      } catch {
        // Audio not available, fail silently
      }
    }
  }, [])

  // Trigger haptic feedback
  const triggerHaptic = useCallback(() => {
    if ('vibrate' in navigator) {
      navigator.vibrate(50)
    }
  }, [])

  // Fetch orders awaiting receipt
  const loadOrders = useCallback(async () => {
    if (!token) return

    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/purchase-orders?status=submitted`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Failed to load orders')

      const data = await response.json()

      // Also get partially received orders
      const partialResponse = await fetch(`${API_BASE}/purchase-orders?status=partially_received`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      let partialOrders: PurchaseOrderSummary[] = []
      if (partialResponse.ok) {
        const partialData = await partialResponse.json()
        partialOrders = partialData.items || []
      }

      // Also get approved orders (ready to be submitted to vendor / received)
      const approvedResponse = await fetch(`${API_BASE}/purchase-orders?status=approved`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      let approvedOrders: PurchaseOrderSummary[] = []
      if (approvedResponse.ok) {
        const approvedData = await approvedResponse.json()
        approvedOrders = approvedData.items || []
      }

      const allOrders = [...(data.items || []), ...partialOrders, ...approvedOrders]
      setOrders(allOrders)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error("We're having trouble loading orders right now. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  // Start receiving session for a PO
  const startReceiving = useCallback(async (poId: number) => {
    if (!token) return

    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/purchase-orders/${poId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Failed to load order details')

      const po: PurchaseOrderDetail = await response.json()

      // Convert to receiving items
      const receivingItems: ReceivingItem[] = po.items.map(item => ({
        ...item,
        pendingReceived: item.received_quantity, // Start with already received
        issues: []
      }))

      const session: ReceivingSession = {
        poId: po.id,
        poNumber: po.po_number,
        vendorName: po.vendor_name,
        items: receivingItems,
        startedAt: new Date().toISOString(),
        lastUpdatedAt: new Date().toISOString()
      }

      setCurrentSession(session)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error("We couldn't start the receiving process. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  // Update received quantity for an item
  const updateReceivedQuantity = useCallback((itemId: number, quantity: number) => {
    if (!currentSession) return

    setCurrentSession(prev => {
      if (!prev) return prev

      const updatedItems = prev.items.map(item => {
        if (item.id === itemId) {
          // Clamp quantity between 0 and ordered quantity
          const clampedQuantity = Math.max(0, Math.min(quantity, item.quantity))
          return { ...item, pendingReceived: clampedQuantity }
        }
        return item
      })

      return { ...prev, items: updatedItems }
    })

    // Feedback
    playSuccessSound()
    triggerHaptic()
  }, [currentSession, playSuccessSound, triggerHaptic])

  // Receive all for an item
  const receiveAll = useCallback((itemId: number) => {
    if (!currentSession) return

    const item = currentSession.items.find(i => i.id === itemId)
    if (item) {
      updateReceivedQuantity(itemId, item.quantity)
    }
  }, [currentSession, updateReceivedQuantity])

  // Mark item as not received
  const markNotReceived = useCallback((itemId: number) => {
    updateReceivedQuantity(itemId, 0)
  }, [updateReceivedQuantity])

  // Add issue to item
  const addIssue = useCallback((itemId: number, issue: Omit<ItemIssue, 'timestamp'>) => {
    if (!currentSession) return

    setCurrentSession(prev => {
      if (!prev) return prev

      const updatedItems = prev.items.map(item => {
        if (item.id === itemId) {
          return {
            ...item,
            issues: [...item.issues, { ...issue, timestamp: new Date().toISOString() }]
          }
        }
        return item
      })

      return { ...prev, items: updatedItems }
    })

    toast.success('Issue reported')
  }, [currentSession])

  // Scan barcode and find matching item
  const scanBarcode = useCallback((barcode: string) => {
    if (!currentSession) return false

    const cleanBarcode = barcode.trim()
    const item = currentSession.items.find(i =>
      i.isbn === cleanBarcode ||
      i.isbn?.replace(/-/g, '') === cleanBarcode.replace(/-/g, '')
    )

    if (item) {
      // Increment received count
      const newQuantity = Math.min(item.pendingReceived + 1, item.quantity)
      updateReceivedQuantity(item.id, newQuantity)
      return true
    }

    toast.error(`No item found with ISBN: ${cleanBarcode}`)
    return false
  }, [currentSession, updateReceivedQuantity])

  // Calculate progress
  const getProgress = useCallback(() => {
    if (!currentSession) return { received: 0, total: 0, percentage: 0 }

    const total = currentSession.items.reduce((sum, item) => sum + item.quantity, 0)
    const received = currentSession.items.reduce((sum, item) => sum + item.pendingReceived, 0)
    const percentage = total > 0 ? Math.round((received / total) * 100) : 0

    return { received, total, percentage }
  }, [currentSession])

  // Get items by status
  const getItemsByStatus = useCallback(() => {
    if (!currentSession) return { fullyReceived: [], partiallyReceived: [], notReceived: [] }

    const fullyReceived = currentSession.items.filter(i => i.pendingReceived >= i.quantity)
    const partiallyReceived = currentSession.items.filter(i => i.pendingReceived > 0 && i.pendingReceived < i.quantity)
    const notReceived = currentSession.items.filter(i => i.pendingReceived === 0)

    return { fullyReceived, partiallyReceived, notReceived }
  }, [currentSession])

  // Queue offline action
  const queueOfflineAction = useCallback((action: Omit<OfflineAction, 'id' | 'timestamp'>) => {
    const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]') as OfflineAction[]
    const newAction: OfflineAction = {
      ...action,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString()
    }
    queue.push(newAction)
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue))
  }, [])

  // Sync offline queue
  const syncOfflineQueue = useCallback(async () => {
    if (!token || !isOnline) return

    const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]') as OfflineAction[]
    if (queue.length === 0) return

    setIsSyncing(true)
    const failedActions: OfflineAction[] = []

    for (const action of queue) {
      try {
        if (action.type === 'receive') {
          await fetch(`${API_BASE}/purchase-orders/${action.payload.poId}/receive`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ items: action.payload.items })
          })
        }
      } catch {
        failedActions.push(action)
      }
    }

    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(failedActions))

    if (failedActions.length === 0) {
      toast.success('All offline changes synced')
    } else {
      toast.error(`${failedActions.length} changes failed to sync`)
    }

    setIsSyncing(false)
  }, [token, isOnline])

  // Submit receiving
  const submitReceiving = useCallback(async () => {
    if (!currentSession) return false

    const items = currentSession.items
      .filter(item => item.pendingReceived > item.received_quantity) // Only items with new receipts
      .map(item => ({
        item_id: item.id,
        received_quantity: item.pendingReceived
      }))

    if (items.length === 0) {
      toast.error("There are no items ready to receive. Please add items first.")
      return false
    }

    // If offline, queue the action
    if (!isOnline) {
      queueOfflineAction({
        type: 'receive',
        payload: {
          poId: currentSession.poId,
          items
        }
      })

      // Clear session
      localStorage.removeItem(STORAGE_KEY)
      setCurrentSession(null)

      toast.success('Receiving saved - will sync when online')
      return true
    }

    // Online - submit directly
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/purchase-orders/${currentSession.poId}/receive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ items })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to submit receiving')
      }

      // Clear session
      localStorage.removeItem(STORAGE_KEY)
      setCurrentSession(null)

      toast.success('Receiving completed successfully!')
      return true
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(error instanceof Error ? error.message : "We couldn't complete the receiving submission. Please try again.")
      return false
    } finally {
      setIsLoading(false)
    }
  }, [currentSession, token, isOnline, queueOfflineAction])

  // Cancel receiving session
  const cancelReceiving = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setCurrentSession(null)
  }, [])

  // Check if there's a pending draft session
  const hasDraftSession = useCallback(() => {
    return localStorage.getItem(STORAGE_KEY) !== null
  }, [])

  return {
    // State
    isLoading,
    orders,
    currentSession,
    isOnline,
    isSyncing,

    // Actions
    loadOrders,
    startReceiving,
    updateReceivedQuantity,
    receiveAll,
    markNotReceived,
    addIssue,
    scanBarcode,
    submitReceiving,
    cancelReceiving,
    syncOfflineQueue,

    // Computed
    getProgress,
    getItemsByStatus,
    hasDraftSession,

    // Feedback
    playSuccessSound,
    triggerHaptic
  }
}