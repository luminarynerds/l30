import * as Sentry from "@sentry/browser"
import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react'
import { getLibraryInfo } from '../api/library-info-api'
import type { LibraryInfo } from '../api/library-info-api'

export type { LibraryInfo, LibraryContactInfo, LibrarySocialLinks, LibraryAddress, BranchSummary } from '../api/library-info-api'

/**
 * Fallback values used while the API response loads or if the call fails.
 * These match the current hardcoded values so the transition is seamless.
 */
const DEFAULT_LIBRARY_INFO: LibraryInfo = {
  code: 'L30',
  name: 'L30 Community Library',
  short_name: 'L30',
  legal_name: null,
  website: 'https://littleschitt.com',
  copyright_holder: 'L30 Community Library',
  timezone: 'America/Toronto',
  contact: {
    email: 'info@library2030.org',
    phone: '(555) 123-4567',
    fax: null,
    contact_email: 'howdy@littleschitt.com',
    privacy_email: 'privacy@littleschitt.com',
    giving_email: 'giving@littleschitt.com',
    events_email: 'events@littleschitt.com',
    makerspace_email: 'makerspace@littleschitt.com',
  },
  social: {
    bluesky: 'https://bsky.app/profile/library2030.org',
    mastodon: 'https://mastodon.social/@library2030',
    facebook: null,
    instagram: null,
  },
  address: {
    address_line1: '1234 Main Street',
    address_line2: null,
    city: "Schitt's Creek",
    state: 'ON',
    zip_code: 'K0L 1T0',
    country: 'Canada',
  },
  branches: [],
}

interface LibraryInfoContextType {
  library: LibraryInfo
  loading: boolean
  refetch: () => Promise<void>
}

const LibraryInfoContext = createContext<LibraryInfoContextType | undefined>(undefined)

export function LibraryInfoProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<LibraryInfo>(DEFAULT_LIBRARY_INFO)
  const [loading, setLoading] = useState(true)

  const fetchLibraryInfo = useCallback(async () => {
    try {
      setLoading(true)
      const response = await getLibraryInfo()
      setLibrary(response)
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
      // Keep default values on failure so the UI still works
      setLibrary(DEFAULT_LIBRARY_INFO)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLibraryInfo()
  }, [fetchLibraryInfo])

  const value = useMemo(
    () => ({ library, loading, refetch: fetchLibraryInfo }),
    [library, loading, fetchLibraryInfo],
  )

  return (
    <LibraryInfoContext.Provider value={value}>
      {children}
    </LibraryInfoContext.Provider>
  )
}

/**
 * Hook to access the current library's identity info.
 *
 * Returns { library, loading, refetch }. The `library` object is always
 * defined (falls back to defaults while loading).
 */
export function useLibraryInfo(): LibraryInfoContextType {
  const context = useContext(LibraryInfoContext)
  if (context === undefined) {
    throw new Error('useLibraryInfo must be used within a LibraryInfoProvider')
  }
  return context
}
