import { useEffect } from 'react'

/**
 * Hook to register the panic alert service worker
 *
 * The service worker ensures panic alerts can be sent even if the main thread is frozen.
 */
export const usePanicAlertServiceWorker = () => {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      console.warn('[PanicAlert] Service Workers not supported')
      return
    }

    const registerServiceWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          '/panic-alert-sw.js',
          {
            scope: '/',
          },
        )

        console.log('[PanicAlert] Service Worker registered successfully:', registration)

        // Request periodic sync for pending alerts if supported
        if ('periodicSync' in registration) {
          try {
            await (registration as any).periodicSync.register('sync-panic-alerts', {
              minInterval: 24 * 60 * 60 * 1000, // 24 hours
            })
          } catch (error: unknown) {
            if (error instanceof Error && error.name === 'NotAllowedError') {
              console.log('[PanicAlert] Periodic sync permission denied')
            } else {
              console.error('[PanicAlert] Error registering periodic sync:', error)
            }
          }
        }

        // Listen for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('[PanicAlert] Service Worker updated')
              }
            })
          }
        })

        // Listen for messages from service worker
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (event.data.type === 'PANIC_ALERT_SENT') {
            console.log('[PanicAlert] Alert confirmed sent:', event.data.alertId)
          }
        })
      } catch (error: unknown) {
        console.error('[PanicAlert] Service Worker registration failed:', error)
      }
    }

    registerServiceWorker()
  }, [])
}
