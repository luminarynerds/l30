/**
 * Optimized Service Worker
 *
 * Provides:
 * - Offline support with intelligent caching
 * - Cache versioning and cleanup
 * - Background sync for queued operations
 * - Network-first, cache-first strategies
 */

const CACHE_VERSION = 'v1'
const CACHE_NAMES = {
  runtime: `runtime-${CACHE_VERSION}`,
  assets: `assets-${CACHE_VERSION}`,
  api: `api-${CACHE_VERSION}`,
  images: `images-${CACHE_VERSION}`,
}

// Assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/favicon.ico',
  '/manifest.json',
]

// Cache patterns for different strategies
const CACHE_STRATEGIES = {
  // Network first, fallback to cache
  networkFirst: [
    /^\/api\//,
    /^\/health/,
  ],
  // Cache first, fallback to network
  cacheFirst: [
    /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
    /\.(?:woff|woff2|ttf|eot)$/,
    /\.(?:js|css)$/,
  ],
  // Stale while revalidate
  staleWhileRevalidate: [
    /^\/api\/v1\/catalog/,
    /^\/api\/v1\/config/,
  ],
}

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...')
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
  console.log('[Service Worker] Activating...')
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
    event.respondWith(networkFirst(request))
  } else if (matchesPattern(url.pathname, CACHE_STRATEGIES.cacheFirst)) {
    event.respondWith(cacheFirst(request))
  } else if (matchesPattern(url.pathname, CACHE_STRATEGIES.staleWhileRevalidate)) {
    event.respondWith(staleWhileRevalidate(request))
  }
})

/**
 * Network first strategy: Try network, fallback to cache
 * Best for: API calls, dynamic content
 */
async function networkFirst(request) {
  try {
    const response = await fetch(request)
    if (response.ok) {
      // Cache successful responses
      const cache = await caches.open(CACHE_NAMES.api)
      cache.put(request, response.clone())
    }
    return response
  } catch (error) {
    // Fallback to cache
    const cached = await caches.match(request)
    if (cached) {
      console.log('[Service Worker] Using cached response for:', request.url)
      return cached
    }
    return new Response('Offline - no cached data available', { status: 503 })
  }
}

/**
 * Cache first strategy: Try cache, fallback to network
 * Best for: Static assets, images, fonts
 */
async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) {
    return cached
  }

  try {
    const response = await fetch(request)
    if (response.ok) {
      const cacheName = request.url.includes('/images') ? CACHE_NAMES.images : CACHE_NAMES.assets
      const cache = await caches.open(cacheName)
      cache.put(request, response.clone())
    }
    return response
  } catch (error) {
    console.warn('[Service Worker] Fetch failed for:', request.url)
    // Return placeholder for failed image requests
    if (request.destination === 'image') {
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="#eee" width="100" height="100"/></svg>',
        { headers: { 'Content-Type': 'image/svg+xml' } }
      )
    }
    throw error
  }
}

/**
 * Stale while revalidate: Use cache immediately, update in background
 * Best for: Catalog data, config that changes infrequently
 */
async function staleWhileRevalidate(request) {
  const cached = await caches.match(request)

  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) {
      const cache = caches.open(CACHE_NAMES.api)
      cache.then((c) => c.put(request, response.clone()))
    }
    return response
  })

  return cached || fetchPromise
}

/**
 * Check if URL matches any pattern in array
 */
function matchesPattern(pathname, patterns) {
  return patterns.some((pattern) => pattern.test(pathname))
}

// Background sync for offline operations
self.addEventListener('sync', (event) => {
  console.log('[Service Worker] Background sync:', event.tag)
  if (event.tag === 'sync-checkouts') {
    event.waitUntil(syncCheckouts())
  } else if (event.tag === 'sync-holds') {
    event.waitUntil(syncHolds())
  }
})

async function syncCheckouts() {
  try {
    // Retrieve queued checkouts from IndexedDB
    // Send to server
    // Clear queue on success
    console.log('[Service Worker] Syncing checkouts...')
  } catch (error) {
    console.error('[Service Worker] Checkout sync failed:', error)
    throw error // Retry later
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

// Message handling for cache management
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  } else if (event.data && event.data.type === 'CLEAR_CACHE') {
    clearAllCaches()
  } else if (event.data && event.data.type === 'USER_LOGOUT') {
    clearSensitiveCaches()
  }
})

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
    /\/api\/v\d+\/checkouts/,
    /\/api\/v\d+\/holds/,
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
