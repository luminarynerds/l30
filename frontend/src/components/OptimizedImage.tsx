/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/set-state-in-effect */
/**
 * Optimized Image Component
 *
 * Provides automatic:
 * - WebP format detection and fallback
 * - Responsive image sizing
 * - Lazy loading with IntersectionObserver
 * - Progressive image loading
 * - Error handling and placeholders
 */

import React, { useEffect, useRef, useState } from 'react'
import {
  supportsWebP,
  getOptimizedImageUrl,
  generateSrcSet,
  RESPONSIVE_IMAGE_SIZES,
  LAZY_LOAD_CONFIG,
} from '@/utils/imageOptimization'

interface OptimizedImageProps {
  src: string
  alt: string
  width?: number
  height?: number
  className?: string
  sizes?: number[]
  isAboveTheFold?: boolean
  placeholder?: string
  onLoad?: () => void
  onError?: () => void
}

/**
 * OptimizedImage Component
 *
 * Example usage:
 * ```tsx
 * <OptimizedImage
 *   src="/catalog/book-cover.jpg"
 *   alt="Book cover"
 *   width={512}
 *   isAboveTheFold={true}
 *   className="rounded-lg shadow"
 * />
 * ```
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  className = '',
  sizes = [RESPONSIVE_IMAGE_SIZES.medium, RESPONSIVE_IMAGE_SIZES.large],
  isAboveTheFold = false,
  placeholder,
  onLoad,
  onError,
}) => {
  const imgRef = useRef<HTMLImageElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [webpSupported, setWebpSupported] = useState(false)
  const [imageSrc, setImageSrc] = useState(isAboveTheFold ? src : undefined)

  // Check WebP support on mount
  useEffect(() => {
    supportsWebP().then(setWebpSupported)
  }, [])

  // Set up lazy loading with IntersectionObserver
  useEffect(() => {
    if (isAboveTheFold) {
      return // Already loaded for above-the-fold images
    }

    const img = imgRef.current
    if (!img || !('IntersectionObserver' in window)) {
      setImageSrc(src)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setImageSrc(src)
            observer.unobserve(img)
          }
        })
      },
      LAZY_LOAD_CONFIG
    )

    observer.observe(img)

    return () => observer.disconnect()
  }, [src, isAboveTheFold])

  const handleLoad = () => {
    setIsLoaded(true)
    onLoad?.()
  }

  const handleError = () => {
    onError?.()
  }

  const srcSet = generateSrcSet(src, sizes)
  const optimizedSrc = getOptimizedImageUrl(src, width, webpSupported)

  return (
    <picture>
      {webpSupported && (
        <source
          srcSet={generateSrcSet(src, sizes).replace(/\?/g, '?format=webp&')}
          type="image/webp"
        />
      )}
      <img
        ref={imgRef}
        src={imageSrc ? optimizedSrc : placeholder}
        srcSet={imageSrc ? srcSet : undefined}
        alt={alt}
        width={width}
        height={height}
        className={`${className} ${isLoaded ? 'opacity-100' : 'opacity-50'} transition-opacity duration-300`}
        loading={isAboveTheFold ? 'eager' : 'lazy'}
        onLoad={handleLoad}
        onError={handleError}
        decoding="async"
      />
    </picture>
  )
}

export default OptimizedImage
