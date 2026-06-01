/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

export default function RouteAnnouncer(): React.ReactElement {
  const location = useLocation()
  const [announcement, setAnnouncement] = useState('')
  const isFirstRender = useRef(true)

  useEffect(() => {
    // Skip initial page load — screen readers already announce the first page
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    // Move focus to the main content region so keyboard/SR users land on the
    // new page instead of staying on a now-stale control. preventScroll avoids
    // scroll-jank (main is tabIndex=-1 and would otherwise be scrolled into view).
    const main = document.getElementById('main-content')
    if (main) {
      main.focus({ preventScroll: true })
    }

    // Small delay to let the new page render and set document.title
    const timeoutId = setTimeout(() => {
      // Prefer document.title with site suffix stripped
      const rawTitle = document.title.replace(/ [-|] .*$/, '').trim()

      if (rawTitle) {
        setAnnouncement(`Navigated to ${rawTitle}`)
      } else {
        // Fallback: try h1, then derive from pathname
        const heading = document.querySelector('h1')
        const pageTitle = heading?.textContent?.trim()

        if (pageTitle) {
          setAnnouncement(`Navigated to ${pageTitle}`)
        } else {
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
