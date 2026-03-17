import { useEffect } from 'react'
import { libraryConfig } from '@/config/library'

const SITE_NAME = `${libraryConfig.cardPrefix} - ${libraryConfig.fullName}`

/**
 * Sets document.title for the current page and restores the default on unmount.
 * @param title - Page-specific title (e.g. "Browse the Catalog"). Pass empty string for homepage default.
 */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME
    return () => {
      document.title = SITE_NAME
    }
  }, [title])
}
