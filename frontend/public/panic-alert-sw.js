/**
 * Service Worker for Panic Alert System
 *
 * Handles panic alert processing even when the main thread is frozen.
 * Logs panic alerts locally and ensures they're delivered to the backend.
 */

const CACHE_NAME = 'panic-alerts-v1'
const PENDING_ALERTS_KEY = 'pending_panic_alerts'

// Handle messages from the main app
self.addEventListener('message', (event) => {
  if (event.data.type === 'PANIC_ALERT') {
    handlePanicAlert(event.data)
  }
})

/**
 * Handle incoming panic alert
 * Stores locally and ensures it's sent to backend
 */
async function handlePanicAlert(alertData) {
  // Store locally in IndexedDB or local storage for resilience
  try {
    await storePanicAlertLocally(alertData)

    // Try to send immediately if online
    if (navigator.onLine) {
      await sendPanicAlertToBackend(alertData)
    } else {
      // Queue for later when online
      self.addEventListener('online', () => {
        sendPanicAlertToBackend(alertData)
      })
    }
  } catch (error) {
    console.error('[PanicAlertSW] Error handling alert:', error)
  }
}

/**
 * Store panic alert locally for recovery
 */
async function storePanicAlertLocally(alertData) {
  try {
    // Use IndexedDB if available
    if ('indexedDB' in self) {
      const db = await openDatabase()
      const tx = db.transaction('panicAlerts', 'readwrite')
      const store = tx.objectStore('panicAlerts')
      await store.add({
        ...alertData,
        storedAt: new Date().toISOString(),
        status: 'pending',
      })
    } else {
      // Fallback to localStorage
      const existing = JSON.parse(
        self.localStorage?.getItem(PENDING_ALERTS_KEY) || '[]'
      )
      existing.push({
        ...alertData,
        storedAt: new Date().toISOString(),
      })
      self.localStorage?.setItem(PENDING_ALERTS_KEY, JSON.stringify(existing))
    }
  } catch (error) {
    console.error('[PanicAlertSW] Error storing alert locally:', error)
  }
}

/**
 * Send panic alert to backend
 */
async function sendPanicAlertToBackend(alertData) {
  try {
    const response = await fetch('/api/v1/panic-alerts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Auth token should be included by fetch API (if configured)
      },
      body: JSON.stringify({
        activation_source: alertData.activation_source || 'hidden_ui_button',
        situation_notes: alertData.situation_notes,
        metadata: {
          ...alertData.metadata,
          sentViaServiceWorker: true,
          timestamp: new Date().toISOString(),
        },
      }),
    })

    if (response.ok) {
      const data = await response.json()
      console.log('[PanicAlertSW] Alert sent successfully:', data.id)

      // Mark as sent in local storage
      await markAlertAsSent(alertData.alertId)

      // Notify main thread about successful send
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({
            type: 'PANIC_ALERT_SENT',
            alertId: data.id,
          })
        })
      })

      return true
    } else {
      console.error('[PanicAlertSW] Failed to send alert:', response.status)
      return false
    }
  } catch (error) {
    console.error('[PanicAlertSW] Error sending alert to backend:', error)
    return false
  }
}

/**
 * Mark alert as sent
 */
async function markAlertAsSent(alertId) {
  try {
    if ('indexedDB' in self) {
      const db = await openDatabase()
      const tx = db.transaction('panicAlerts', 'readwrite')
      const store = tx.objectStore('panicAlerts')
      const request = store.query((record) => record.alertId === alertId)
      const record = await request
      if (record) {
        record.status = 'sent'
        await store.put(record)
      }
    }
  } catch (error) {
    console.error('[PanicAlertSW] Error marking alert as sent:', error)
  }
}

/**
 * Open IndexedDB database
 */
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = self.indexedDB.open('PanicAlerts', 1)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains('panicAlerts')) {
        db.createObjectStore('panicAlerts', { keyPath: 'id', autoIncrement: true })
      }
    }
  })
}

/**
 * Periodic background sync for pending alerts
 * This helps ensure alerts are sent even if device goes offline temporarily
 */
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-panic-alerts') {
    event.waitUntil(syncPendingAlerts())
  }
})

async function syncPendingAlerts() {
  try {
    // Get all pending alerts from storage
    const pendingAlerts = await getPendingAlerts()

    for (const alert of pendingAlerts) {
      const success = await sendPanicAlertToBackend(alert)
      if (success) {
        await markAlertAsSent(alert.alertId)
      }
    }
  } catch (error) {
    console.error('[PanicAlertSW] Error syncing pending alerts:', error)
  }
}

/**
 * Get pending alerts from storage
 */
async function getPendingAlerts() {
  try {
    if ('indexedDB' in self) {
      const db = await openDatabase()
      const tx = db.transaction('panicAlerts', 'readonly')
      const store = tx.objectStore('panicAlerts')
      // Get all pending alerts
      const request = store.getAll()
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } else {
      // Fallback to localStorage
      return JSON.parse(self.localStorage?.getItem(PENDING_ALERTS_KEY) || '[]')
    }
  } catch (error) {
    console.error('[PanicAlertSW] Error getting pending alerts:', error)
    return []
  }
}

/**
 * Handle install event
 */
self.addEventListener('install', () => {
  console.log('[PanicAlertSW] Service Worker installed')
  self.skipWaiting()
})

/**
 * Handle activate event
 */
self.addEventListener('activate', () => {
  console.log('[PanicAlertSW] Service Worker activated')
  self.clients.claim()
})
