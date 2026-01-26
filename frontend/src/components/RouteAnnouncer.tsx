import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * RouteAnnouncer component for screen reader users.
 * Announces page navigation changes to assistive technologies using an ARIA live region.
 * This ensures that when users navigate via keyboard or screen reader, they are
 * informed of the new page content.
 */
export default function RouteAnnouncer(): React.ReactElement {
  const location = useLocation()
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    // Small delay to allow the new page's h1 to render
    const timeoutId = setTimeout(() => {
      // Try to get the page title from the h1 element
      const heading = document.querySelector('h1')
      const pageTitle = heading?.textContent?.trim()

      if (pageTitle) {
        setAnnouncement(`Navigated to ${pageTitle}`)
      } else {
        // Fallback: create a readable title from the pathname
        const pathSegments = location.pathname.split('/').filter(Boolean)
        if (pathSegments.length === 0) {
          setAnnouncement('Navigated to Home page')
        } else {
          const lastSegment = pathSegments[pathSegments.length - 1] || 'page'
          const readableTitle = lastSegment
            .replace(/-/g, ' ')
            .replace(/\b\w/g, (char) => char.toUpperCase())
          setAnnouncement(`Navigated to ${readableTitle} page`)
        }
      }
    }, 100)

    return () => clearTimeout(timeoutId)
  }, [location.pathname])

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement}
    </div>
  )
}
