import { useEffect } from 'react'

interface PageMeta {
  title?: string
  description?: string
  canonicalPath?: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  ogType?: string
}

const SITE_NAME = 'L30 Community Library'
const BASE_URL = 'https://littleschitt.com'
const DEFAULT_DESCRIPTION = 'L30 Community Library - Search the catalog, reserve a room, check your holds, find events.'
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`

function setMetaTag(selector: string, content: string): void {
  const el = document.querySelector(selector)
  if (el) el.setAttribute('content', content)
}

/**
 * Sets page title, meta description, canonical URL, and OG tags.
 * Restores defaults on unmount.
 */
export function usePageMeta(meta: PageMeta): void {
  useEffect(() => {
    // Title
    document.title = meta.title ? `${meta.title} | ${SITE_NAME}` : SITE_NAME

    // Meta description
    if (meta.description) {
      setMetaTag('meta[name="description"]', meta.description)
    }

    // Canonical URL
    if (meta.canonicalPath) {
      const canonical = document.querySelector('link[rel="canonical"]')
      if (canonical) canonical.setAttribute('href', `${BASE_URL}${meta.canonicalPath}`)
    }

    // OG tags
    setMetaTag('meta[property="og:url"]', `${BASE_URL}${meta.canonicalPath || '/'}`)
    if (meta.ogTitle || meta.title) {
      setMetaTag('meta[property="og:title"]', meta.ogTitle || `${meta.title} | ${SITE_NAME}`)
    }
    if (meta.ogDescription || meta.description) {
      setMetaTag('meta[property="og:description"]', meta.ogDescription || meta.description || DEFAULT_DESCRIPTION)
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
      document.title = SITE_NAME
      setMetaTag('meta[name="description"]', DEFAULT_DESCRIPTION)
      const canonical = document.querySelector('link[rel="canonical"]')
      if (canonical) canonical.setAttribute('href', BASE_URL + '/')
      setMetaTag('meta[property="og:url"]', BASE_URL + '/')
      setMetaTag('meta[property="og:title"]', 'L30 - Community Library')
      setMetaTag('meta[property="og:description"]', DEFAULT_DESCRIPTION)
      setMetaTag('meta[property="og:image"]', DEFAULT_OG_IMAGE)
      setMetaTag('meta[property="og:type"]', 'website')
      setMetaTag('meta[name="twitter:description"]', DEFAULT_DESCRIPTION)
    }
  }, [meta.title, meta.description, meta.canonicalPath, meta.ogTitle, meta.ogDescription, meta.ogImage, meta.ogType])
}
