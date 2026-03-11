import { useEffect } from 'react'

const SITE_NAME = 'LSCRL - Little Schitt Creek Regional Library'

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
