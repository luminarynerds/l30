/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useLocation, useParams } from 'react-router-dom'
import { useMemo } from 'react'

export interface Breadcrumb {
  label: string
  path: string
  isCurrentPage?: boolean
}

export function useBreadcrumbs(): Breadcrumb[] {
  const location = useLocation()
  const params = useParams()

  // eslint-disable-next-line complexity
  return useMemo(() => {
    const pathSegments = location.pathname.split('/').filter(Boolean)
    const breadcrumbs: Breadcrumb[] = [
      { label: 'Home', path: '/' }
    ]

    // Build breadcrumbs based on route structure
    let currentPath = ''

    for (let i = 0; i < pathSegments.length; i++) {
      const segment = pathSegments[i]
      if (!segment) continue

      currentPath += `/${segment}`
      const isLast = i === pathSegments.length - 1

      // Map routes to readable labels
      const decoded = decodeURIComponent(segment)
      let label = decoded
        ? decoded.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : ''

      // Special cases for common routes
      switch (segment) {
        case 'catalog':
          label = 'Catalog'
          break
        case 'events':
          label = 'Events'
          break
        case 'programs':
          label = 'Reading Programs'
          break
        case 'digital':
          label = 'Digital Resources'
          break
        case 'ai':
          label = 'AI Tools'
          break
        case 'indie':
          label = 'Local Authors'
          break
        case 'learn':
          label = 'Learn'
          break
        case 'account':
          label = 'My Account'
          break
        case 'staff':
          label = 'Staff Portal'
          break
        case 'admin':
          label = 'Admin Panel'
          break
        case 'board':
          label = 'Board Portal'
          break
        case 'accessibility':
          label = 'Accessibility'
          break
        case 'faq':
          label = 'FAQ'
          break
        case 'blog':
          label = 'Field Notes'
          break
        case 'ask-librarian':
          label = 'Ask a Librarian'
          break
        case 'public-reading-lists':
          label = 'Public Reading Lists'
          break
        case 'banned-books':
          label = 'Intellectual Freedom'
          break
        case 'ban-tracker':
          label = 'Ban Tracker'
          break
        case 'advocacy':
          label = 'Advocacy Hub'
          break
        case 'about-us':
          label = 'About Us'
          break
        case 'our-story':
          label = 'Our Story'
          break
        case 'donate':
          label = 'Donate'
          break
        case 'privacy':
          label = 'Privacy Policy'
          break
        case 'terms':
          label = 'Terms of Service'
          break
        case 'dmca':
          label = 'DMCA Notice'
          break
        case 'tech-support':
          label = 'Tech Support'
          break
        case 'my-books':
          label = 'My Books'
          break
        case 'my-shelf':
          label = 'My Shelf'
          break
        case 'book-clubs':
          label = 'Book Clubs'
          break
        case 'learning-paths':
          label = 'Learning Paths'
          break
        case 'interlibrary-loan':
          label = 'Interlibrary Loan'
          break
        case 'card-application':
        case 'apply-for-card':
          label = 'Library Card Application'
          break
        case 'course':
          // 'course' is an intermediate path segment (/learn/course/:id) with no
          // page of its own. When an id follows, skip it so the id terminal below
          // carries the "Course Details" label instead of producing a dead crumb.
          if (!isLast) {
            continue
          }
          label = 'Courses'
          break
        case 'lesson':
          label = 'Lesson'
          break
        case 'item':
          label = 'Item Details'
          break
        case 'event':
          label = 'Event Details'
          break
        case 'reading-review':
          label = 'Reading Review'
          break
        case 'indie-review':
          label = 'Indie Authors'
          break
        case 'strategic':
          label = 'My Goals'
          break
        case 'positivity':
          label = 'Positivity Hub'
          break
        case 'program-planning':
          label = 'Program Planning'
          break
        case 'cataloging':
          label = 'Cataloging'
          break
        case 'acquisition':
          label = 'Acquisitions'
          break
        case 'inventory':
          label = 'Inventory'
          break
        case 'training':
          label = 'Training'
          break
        case 'circulation':
          label = 'Circulation'
          break
        case 'patrons':
          label = 'Patrons'
          break
        case 'reports':
          label = 'Reports'
          break
      }

      // Skip path-structure segments that don't correspond to real pages
      if (segment === 'book' && pathSegments[i - 1] === 'indie') {
        continue
      }
      if (segment === 'author' && pathSegments[i - 1] === 'indie') {
        continue
      }
      if (segment === 'genre' && pathSegments[i - 1] === 'indie') {
        continue
      }

      // For slug-based detail pages (e.g. /indie/book/my-title-42),
      // strip the trailing numeric ID so breadcrumbs don't expose DB IDs
      const prevSegment = i > 0 ? pathSegments[i - 1] : ''
      if ((prevSegment === 'book' || prevSegment === 'author') && pathSegments[i - 2] === 'indie') {
        label = decoded.replace(/-\d+$/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      }

      // Skip numeric IDs unless they're the last segment
      if (!isNaN(Number(segment)) && !isLast) {
        continue
      }

      // For numeric IDs at the end, label by the parent segment so detail pages
      // read as "Course Details" / "Path Details" instead of a bare "Details".
      if (!isNaN(Number(segment)) && isLast) {
        label =
          prevSegment === 'course'
            ? 'Course Details'
            : prevSegment === 'learning-paths'
              ? 'Path Details'
              : 'Details'
      }

      breadcrumbs.push({
        label,
        path: currentPath,
        isCurrentPage: isLast
      })
    }

    return breadcrumbs
  }, [location.pathname, params])
}
