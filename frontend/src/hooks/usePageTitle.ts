import { useEffect } from 'react'

const SITE_NAME = 'L/30 Community Library'

/**
 * Sets document.title for the current page and restores the default on unmount.
 * Optionally sets <meta name="description"> and restores the previous value on unmount.
 * @param title - Page-specific title (e.g. "Browse the Catalog"). Pass empty string for homepage default.
 * @param description - Optional meta description for the page.
 */
export function usePageTitle(title: string, description?: string): void {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME

    let previousDescription: string | undefined
    if (description) {
      let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null
      if (!meta) {
        meta = document.createElement('meta')
        meta.name = 'description'
        document.head.appendChild(meta)
      }
      previousDescription = meta.content
      meta.content = description
    }

    return () => {
      document.title = SITE_NAME
      if (description) {
        const meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null
        if (meta && previousDescription !== undefined) {
          meta.content = previousDescription
        }
      }
    }
  }, [title, description])
}
