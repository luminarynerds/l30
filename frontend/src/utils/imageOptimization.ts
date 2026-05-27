/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export function ensureHttps(url: string | null | undefined): string | null | undefined {
  if (!url) return url
  if (url.startsWith('http://')) {
    return 'https://' + url.slice(7)
  }
  return url
}

export function supportsWebP(): Promise<boolean> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1

    const webp = canvas.toDataURL('image/webp')
    resolve(webp.indexOf('image/webp') === 5)
  })
}

export function getOptimizedImageUrl(
  imagePath: string,
  width?: number,
  useWebP?: boolean
): string {
  // If path already has query params, append to existing
  const separator = imagePath.includes('?') ? '&' : '?'

  let optimizedPath = imagePath

  // Add width parameter for dynamic resizing
  if (width) {
    optimizedPath += `${separator}w=${width}`
  }

  // Note: Actual WebP conversion would be handled by CDN or backend
  // This utility prepares the parameters for such services
  if (useWebP) {
    optimizedPath += `${imagePath.includes('?') ? '&' : '?'}format=webp`
  }

  return optimizedPath
}

/**
 * Responsive image sizes for common breakpoints
 */
export const RESPONSIVE_IMAGE_SIZES = {
  thumbnail: 64,
  small: 256,
  medium: 512,
  large: 1024,
  xlarge: 2048,
}

export function generateSrcSet(
  basePath: string,
  sizes: number[] = [256, 512, 1024]
): string {
  return sizes
    .map((size) => {
      const url = getOptimizedImageUrl(basePath, size)
      return `${url} ${size}w`
    })
    .join(', ')
}

export function getImageSizeHints(containerWidth: number): string {
  // Common breakpoints
  if (containerWidth <= 320) return '100vw'
  if (containerWidth <= 640) return '90vw'
  if (containerWidth <= 1024) return '80vw'
  return '50vw'
}

/**
 * Image lazy-loading configuration
 */
export const LAZY_LOAD_CONFIG = {
  // Intersection Observer options for lazy loading
  rootMargin: '50px', // Start loading 50px before image enters viewport
  threshold: 0,
}

export function generatePictureSources(
  imagePath: string,
  maxWidth?: number
): string {
  const webpSrc = getOptimizedImageUrl(imagePath, maxWidth, true)
  const jpegSrc = getOptimizedImageUrl(imagePath, maxWidth, false)

  return `
    <source srcset="${webpSrc}" type="image/webp">
    <source srcset="${jpegSrc}" type="image/jpeg">
  `.trim()
}

export function getImageLoadingStrategy(isAboveTheFold: boolean): 'eager' | 'lazy' {
  return isAboveTheFold ? 'eager' : 'lazy'
}

export function preloadImage(imagePath: string): void {
  if (typeof document === 'undefined') return

  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.href = imagePath
  document.head.appendChild(link)
}

export function prefetchImages(imagePaths: string[]): void {
  if (typeof document === 'undefined') return

  imagePaths.forEach((path) => {
    const link = document.createElement('link')
    link.rel = 'prefetch'
    link.href = path
    document.head.appendChild(link)
  })
}

export function addCacheBuster(imagePath: string, version?: string): string {
  const timestamp = version || new Date().getTime().toString()
  const separator = imagePath.includes('?') ? '&' : '?'
  return `${imagePath}${separator}v=${timestamp}`
}
