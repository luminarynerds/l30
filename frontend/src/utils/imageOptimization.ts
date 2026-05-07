/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Image Optimization Utilities
 *
 * Provides utilities for:
 * - WebP format detection and fallback
 * - Responsive image sizing
 * - Lazy loading images
 * - Image compression recommendations
 */

/**
 * Ensure an image URL uses HTTPS to prevent mixed content warnings.
 * Upgrades http:// to https:// for external URLs. Leaves relative paths,
 * data URIs, and already-HTTPS URLs unchanged.
 */
export function ensureHttps(url: string | null | undefined): string | null | undefined {
  if (!url) return url
  if (url.startsWith('http://')) {
    return 'https://' + url.slice(7)
  }
  return url
}

/**
 * Check if browser supports WebP format
 */
export function supportsWebP(): Promise<boolean> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1

    const webp = canvas.toDataURL('image/webp')
    resolve(webp.indexOf('image/webp') === 5)
  })
}

/**
 * Get optimized image URL with format selection and sizing
 * @param imagePath - Original image path
 * @param width - Desired image width
 * @param useWebP - Force WebP format if browser supports it
 */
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

/**
 * Generate srcset string for responsive images
 * @param basePath - Base image path
 * @param sizes - Array of sizes to generate srcset for
 */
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

/**
 * Get image size hints for responsive loading
 */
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

/**
 * Get picture source elements for WebP fallback
 */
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

/**
 * Image loading strategy recommendations based on viewport
 */
export function getImageLoadingStrategy(isAboveTheFold: boolean): 'eager' | 'lazy' {
  return isAboveTheFold ? 'eager' : 'lazy'
}

/**
 * Preload images for faster loading
 */
export function preloadImage(imagePath: string): void {
  if (typeof document === 'undefined') return

  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.href = imagePath
  document.head.appendChild(link)
}

/**
 * Prefetch images that user is likely to visit next
 */
export function prefetchImages(imagePaths: string[]): void {
  if (typeof document === 'undefined') return

  imagePaths.forEach((path) => {
    const link = document.createElement('link')
    link.rel = 'prefetch'
    link.href = path
    document.head.appendChild(link)
  })
}

/**
 * Cache-busting helper for images
 * Useful for updating images without clearing full cache
 */
export function addCacheBuster(imagePath: string, version?: string): string {
  const timestamp = version || new Date().getTime().toString()
  const separator = imagePath.includes('?') ? '&' : '?'
  return `${imagePath}${separator}v=${timestamp}`
}
