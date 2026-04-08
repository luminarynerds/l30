import { useEffect } from 'react'
import { useLibraryInfo } from '@/contexts/LibraryInfoContext'

interface PageMeta {
  title?: string
  description?: string
  canonicalPath?: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  ogType?: string
}

function setMetaTag(selector: string, content: string): void {
  const el = document.querySelector(selector)
  if (el) el.setAttribute('content', content)
}

/**
 * Sets page title, meta description, canonical URL, and OG tags.
 * Restores defaults on unmount.
 *
 * Library name and base URL are read from LibraryInfoContext so
 * another library deploying this system gets correct page titles
 * and OG metadata without code changes.
 */
export function usePageMeta(meta: PageMeta): void {
  const { library } = useLibraryInfo()
  const siteName = library.name
  const baseUrl = library.website || ''
  const defaultDescription = `${siteName} - Search the catalog, reserve a room, check your holds, find events.`
  const defaultOgImage = `${baseUrl}/og-image.png`

  useEffect(() => {
    // Title
    document.title = meta.title ? `${meta.title} | ${siteName}` : siteName

    // Meta description
    if (meta.description) {
      setMetaTag('meta[name="description"]', meta.description)
    }

    // Canonical URL
    if (meta.canonicalPath) {
      const canonical = document.querySelector('link[rel="canonical"]')
      if (canonical) canonical.setAttribute('href', `${baseUrl}${meta.canonicalPath}`)
    }

    // OG tags
    setMetaTag('meta[property="og:url"]', `${baseUrl}${meta.canonicalPath || '/'}`)
    if (meta.ogTitle || meta.title) {
      setMetaTag('meta[property="og:title"]', meta.ogTitle || `${meta.title} | ${siteName}`)
    }
    if (meta.ogDescription || meta.description) {
      setMetaTag('meta[property="og:description"]', meta.ogDescription || meta.description || defaultDescription)
    }
    if (meta.ogImage) {
      setMetaTag('meta[property="og:image"]', meta.ogImage)
    }
    if (meta.ogType) {
      setMetaTag('meta[property="og:type"]', meta.ogType)
    }

    // Twitter
    if (meta.description) {
      setMetaTag('meta[name="twitter:description"]', meta.description)
    }

    return () => {
      document.title = siteName
      setMetaTag('meta[name="description"]', defaultDescription)
      const canonical = document.querySelector('link[rel="canonical"]')
      if (canonical) canonical.setAttribute('href', baseUrl + '/')
      setMetaTag('meta[property="og:url"]', baseUrl + '/')
      setMetaTag('meta[property="og:title"]', siteName)
      setMetaTag('meta[property="og:description"]', defaultDescription)
      setMetaTag('meta[property="og:image"]', defaultOgImage)
      setMetaTag('meta[property="og:type"]', 'website')
      setMetaTag('meta[name="twitter:description"]', defaultDescription)
    }
  }, [meta.title, meta.description, meta.canonicalPath, meta.ogTitle, meta.ogDescription, meta.ogImage, meta.ogType, siteName, baseUrl, defaultDescription, defaultOgImage])
}
