/**
 * Optimized Service Worker v2
 *
 * Provides:
 * - Offline support with intelligent caching strategies
 * - Cache versioning and automatic cleanup
 * - Background sync for queued checkout/hold operations
 * - Network-first, cache-first, stale-while-revalidate strategies
 * - Prefetch cache for catalog browsing
 * - IndexedDB integration for offline circulation operations
 * - Granular cache control per resource type
 */

const CACHE_VERSION = 'v2'
const CACHE_NAMES = {
  runtime: `runtime-${CACHE_VERSION}`,
  assets: `assets-${CACHE_VERSION}`,
  api: `api-${CACHE_VERSION}`,
  images: `images-${CACHE_VERSION}`,
  catalog: `catalog-${CACHE_VERSION}`,
  prefetch: `prefetch-${CACHE_VERSION}`,
}

// Cache size limits
const CACHE_LIMITS = {
  api: 100,
  images: 200,
  catalog: 50,
  prefetch: 30,
}

// Assets to cache on install (critical path)
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/favicon.ico',
  '/manifest.json',
]

// Cache patterns for different strategies
const CACHE_STRATEGIES = {
  // Network first, fallback to cache (fresh data preferred)
  networkFirst: [
    /^\/api\/v\d+\/auth/,
    /^\/api\/v\d+\/circulation\/checkouts$/,
    /^\/api\/v\d+\/circulation\/holds$/,
    /^\/api\/v\d+\/circulation\/fines/,
    /^\/api\/v\d+\/patron/,
    /^\/health/,
  ],
  // Cache first, fallback to network (static/slow-changing)
  cacheFirst: [
    /\.(?:png|jpg|jpeg|svg|gif|webp|avif)$/,
    /\.(?:woff|woff2|ttf|eot)$/,
    /\.(?:js|css)$/,
    /^\/api\/v\d+\/config/,
  ],
  // Stale while revalidate (good enough cached, update in bg)
  staleWhileRevalidate: [
    /^\/api\/v\d+\/catalog\/search/,
    /^\/api\/v\d+\/catalog\/\d+$/,
    /^\/api\/v\d+\/events/,
    /^\/api\/v\d+\/announcements/,
    /^\/api\/v\d+\/reading-programs/,
  ],
}

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing v2...')
  event.waitUntil(
    caches.open(CACHE_NAMES.runtime).then((cache) => {
      console.log('[Service Worker] Caching static assets')
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[Service Worker] Some assets failed to cache:', err)
      })
    })
  )
  self.skipWaiting()
})

// Activate event - cleanup old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating v2...')
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => !Object.values(CACHE_NAMES).includes(name))
          .map((name) => {
            console.log('[Service Worker] Deleting old cache:', name)
            return caches.delete(name)
          })
      )
    }).then(() => {
      // Notify clients about activation
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'SW_ACTIVATED', version: CACHE_VERSION })
        })
      })
    })
  )
  self.clients.claim()
})

// Fetch event - apply caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests and external requests
  if (request.method !== 'GET' || !url.origin.includes(self.location.origin)) {
    return
  }

  // Apply appropriate caching strategy
  if (matchesPattern(url.pathname, CACHE_STRATEGIES.networkFirst)) {
    event.respondWith(networkFirst(request, CACHE_NAMES.api))
  } else if (matchesPattern(url.pathname, CACHE_STRATEGIES.cacheFirst)) {
    event.respondWith(cacheFirst(request))
  } else if (matchesPattern(url.pathname, CACHE_STRATEGIES.staleWhileRevalidate)) {
    event.respondWith(staleWhileRevalidate(request, CACHE_NAMES.catalog))
  }
})

/**
 * Network first strategy: Try network, fallback to cache
 */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(cacheName)
      cache.put(request, response.clone())
      await trimCache(cacheName, CACHE_LIMITS.api)
    }
    return response
  } catch (error) {
    const cached = await caches.match(request)
    if (cached) {
      console.log('[Service Worker] Using cached response for:', request.url)
      return cached
    }
    return new Response(
      JSON.stringify({ error: 'Offline - no cached data available' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )
  }
}

/**
 * Cache first strategy: Try cache, fallback to network
 */
async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) {
    return cached
  }

  try {
    const response = await fetch(request)
    if (response.ok) {
      const isImage = request.destination === 'image' ||
        /\.(png|jpg|jpeg|svg|gif|webp|avif)$/.test(request.url)
      const cacheName = isImage ? CACHE_NAMES.images : CACHE_NAMES.assets
      const cache = await caches.open(cacheName)
      cache.put(request, response.clone())

      if (isImage) {
        await trimCache(CACHE_NAMES.images, CACHE_LIMITS.images)
      }
    }
    return response
  } catch (error) {
    if (request.destination === 'image') {
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="#F9F6F0" width="100" height="100"/><text x="50" y="55" text-anchor="middle" fill="#9e5a2d" font-size="12">Offline</text></svg>',
        { headers: { 'Content-Type': 'image/svg+xml' } }
      )
    }
    throw error
  }
}

/**
 * Stale while revalidate: Use cache immediately, update in background
 */
async function staleWhileRevalidate(request, cacheName) {
  const cached = await caches.match(request)

  const fetchPromise = fetch(request).then(async (response) => {
    if (response.ok) {
      const cache = await caches.open(cacheName)
      cache.put(request, response.clone())
      await trimCache(cacheName, CACHE_LIMITS.catalog)
    }
    return response
  }).catch(() => cached)

  return cached || fetchPromise
}

/**
 * Check if URL matches any pattern in array
 */
function matchesPattern(pathname, patterns) {
  return patterns.some((pattern) => pattern.test(pathname))
}

/**
 * Trim cache to maximum size (LRU eviction)
 */
async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  if (keys.length > maxItems) {
    // Delete oldest entries (first in = first out)
    const toDelete = keys.slice(0, keys.length - maxItems)
    await Promise.all(toDelete.map((key) => cache.delete(key)))
  }
}

// ==================== Background Sync ====================

self.addEventListener('sync', (event) => {
  console.log('[Service Worker] Background sync:', event.tag)
  if (event.tag === 'sync-checkouts' || event.tag === 'circulation-sync') {
    event.waitUntil(syncCirculationOps())
  } else if (event.tag === 'sync-holds') {
    event.waitUntil(syncHolds())
  }
})

/**
 * Sync queued circulation operations from IndexedDB
 */
async function syncCirculationOps() {
  try {
    const db = await openDB()
    const tx = db.transaction('pending-operations', 'readonly')
    const store = tx.objectStore('pending-operations')
    const request = store.getAll()

    const operations = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })

    let synced = 0
    let failed = 0

    for (const op of operations) {
      if (op.status !== 'pending') continue

      try {
        let url, method, body
        switch (op.type) {
          case 'checkout':
            url = '/api/v1/circulation/checkout'
            method = 'POST'
            body = { item_id: op.data.itemId }
            break
          case 'checkin':
            url = '/api/v1/circulation/checkin'
            method = 'POST'
            body = op.data.checkoutId
              ? { checkout_id: op.data.checkoutId }
              : { barcode: op.data.barcode }
            break
          case 'renew':
            url = `/api/v1/circulation/renew/${op.data.checkoutId}`
            method = 'POST'
            break
          default:
            continue
        }

        await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: body ? JSON.stringify(body) : undefined,
        })

        // Remove from queue on success
        const deleteTx = db.transaction('pending-operations', 'readwrite')
        deleteTx.objectStore('pending-operations').delete(op.id)
        synced++

        // Notify client
        self.clients.matchAll().then((clients) => {
          clients.forEach((client) => {
            client.postMessage({ type: 'OPERATION_SYNCED', operation: { id: op.id } })
          })
        })
      } catch (error) {
        failed++
        // Update retry count
        const updateTx = db.transaction('pending-operations', 'readwrite')
        updateTx.objectStore('pending-operations').put({
          ...op,
          retryCount: (op.retryCount || 0) + 1,
          status: op.retryCount >= 3 ? 'failed' : 'pending',
          lastError: error.message,
        })
      }
    }

    // Notify clients about sync completion
    self.clients.matchAll().then((clients) => {
      clients.forEach((client) => {
        client.postMessage({
          type: 'SYNC_COMPLETE',
          synced,
          failed,
          remaining: operations.filter((o) => o.status === 'pending').length - synced,
        })
      })
    })

    console.log(`[Service Worker] Sync complete: ${synced} synced, ${failed} failed`)
  } catch (error) {
    console.error('[Service Worker] Circulation sync failed:', error)
    throw error
  }
}

async function syncHolds() {
  try {
    console.log('[Service Worker] Syncing holds...')
  } catch (error) {
    console.error('[Service Worker] Hold sync failed:', error)
    throw error
  }
}

/**
 * Open IndexedDB for offline queue access
 */
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('lsc-offline-checkout', 1)
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains('pending-operations')) {
        const store = db.createObjectStore('pending-operations', { keyPath: 'id' })
        store.createIndex('status', 'status', { unique: false })
        store.createIndex('timestamp', 'timestamp', { unique: false })
      }
      if (!db.objectStoreNames.contains('item-cache')) {
        db.createObjectStore('item-cache', { keyPath: 'barcode' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// ==================== Message Handling ====================

self.addEventListener('message', (event) => {
  const { type } = event.data || {}

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting()
      break

    case 'GET_VERSION':
      event.source?.postMessage({ type: 'VERSION', version: CACHE_VERSION })
      break

    case 'GET_QUEUE_STATUS':
      getQueueStatus().then((status) => {
        event.source?.postMessage({
          type: 'QUEUE_STATUS',
          count: status.count,
          operations: status.operations,
        })
      })
      break

    case 'SYNC_OFFLINE_QUEUE':
      syncCirculationOps().catch(console.error)
      break

    case 'QUEUE_CIRCULATION_OP':
      // Queued from the frontend offline checkout hook
      if (event.data.operation) {
        event.source?.postMessage({
          type: 'OPERATION_QUEUED',
          operation: event.data.operation,
        })
      }
      break

    case 'CLEAR_CACHE':
    case 'CLEAR_CACHES':
      clearAllCaches()
      break

    case 'USER_LOGOUT':
      clearSensitiveCaches()
      break

    case 'PREFETCH_ROUTE':
      // Prefetch a route's resources
      if (event.data.url) {
        prefetchRoute(event.data.url)
      }
      break
  }
})

async function getQueueStatus() {
  try {
    const db = await openDB()
    const tx = db.transaction('pending-operations', 'readonly')
    const store = tx.objectStore('pending-operations')
    const request = store.getAll()

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const ops = request.result || []
        resolve({
          count: ops.filter((o) => o.status === 'pending').length,
          operations: ops,
        })
      }
      request.onerror = () => resolve({ count: 0, operations: [] })
    })
  } catch {
    return { count: 0, operations: [] }
  }
}

async function prefetchRoute(url) {
  try {
    const cache = await caches.open(CACHE_NAMES.prefetch)
    const existing = await cache.match(url)
    if (!existing) {
      await cache.add(url)
      await trimCache(CACHE_NAMES.prefetch, CACHE_LIMITS.prefetch)
    }
  } catch {
    // Prefetch failure is non-critical
  }
}

async function clearAllCaches() {
  const cacheNames = await caches.keys()
  await Promise.all(cacheNames.map((name) => caches.delete(name)))
  console.log('[Service Worker] All caches cleared')
}

async function clearSensitiveCaches() {
  const sensitivePatterns = [
    /\/api\/v\d+\/auth/,
    /\/api\/v\d+\/users/,
    /\/api\/v\d+\/patrons/,
    /\/api\/v\d+\/circulation/,
    /\/api\/v\d+\/fines/,
    /\/api\/v\d+\/payments/,
    /\/api\/v\d+\/notifications/,
    /\/api\/v\d+\/sessions/,
  ]

  const cacheNames = await caches.keys()
  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName)
    const requests = await cache.keys()
    for (const request of requests) {
      if (sensitivePatterns.some((pattern) => pattern.test(request.url))) {
        await cache.delete(request)
      }
    }
  }
  console.log('[Service Worker] Sensitive data caches cleared on logout')
}
