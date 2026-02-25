/**
 * Social sharing button component
 * Displays share buttons for multiple platforms with icons and tracking
 */

import React, { useEffect, useMemo, useState } from 'react'
import { Copy, Facebook, Mail, Share2, Linkedin, Twitter } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import {
  shareResource,
  getShareStats,
  buildShareableResource,
  fetchSharingConfig,
  type ShareableResourceType,
  type ShareStats,
  type SharePlatform,
  type SharingConfig,
} from '@/api/share-service'

interface ShareButtonProps {
  /**
   * Type of resource being shared
   */
  resourceType: ShareableResourceType

  /**
   * ID of the resource
   */
  resourceId: number

  /**
   * Title of the resource
   */
  title: string

  /**
   * Description of the resource (optional)
   */
  description?: string

  /**
   * Author of the resource (for books)
   */
  author?: string

  /**
   * Date of the resource (for events)
   */
  date?: string

  /**
   * Image URL for the resource
   */
  imageUrl?: string

  /**
   * Custom URL to share (defaults to current page)
   */
  customUrl?: string

  /**
   * Variant of the button
   */
  variant?: 'default' | 'outline' | 'ghost' | 'compact'

  /**
   * Show share count
   */
  showCount?: boolean

  /**
   * Show only specific platforms (defaults to all common ones)
   */
  platforms?: SharePlatform[]

  /**
   * Callback when share is successful
   */
  onShare?: (platform: SharePlatform) => void

  /**
   * Additional CSS classes
   */
  className?: string
}

const DEFAULT_PLATFORMS: SharePlatform[] = ['copy_link', 'facebook', 'twitter', 'email']

const PLATFORM_CONFIG: Record<
  SharePlatform,
  {
    label: string
    icon: React.ReactNode
    color: string
  }
> = {
  facebook: {
    label: 'Facebook',
    icon: <Facebook aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-blue-600 hover:bg-blue-700',
  },
  twitter: {
    label: 'Twitter',
    icon: <Twitter aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-sky-500 hover:bg-sky-600',
  },
  linkedin: {
    label: 'LinkedIn',
    icon: <Linkedin aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-blue-700 hover:bg-blue-800',
  },
  reddit: {
    label: 'Reddit',
    icon: <Share2 aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-orange-600 hover:bg-orange-700',
  },
  email: {
    label: 'Email',
    icon: <Mail aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-earth-600 hover:bg-earth-700',
  },
  copy_link: {
    label: 'Copy Link',
    icon: <Copy aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-earth-700 hover:bg-earth-800',
  },
  whatsapp: {
    label: 'WhatsApp',
    icon: <Share2 aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-green-600 hover:bg-green-700',
  },
  telegram: {
    label: 'Telegram',
    icon: <Share2 aria-hidden="true" className="w-4 h-4" />,
    color: 'bg-sky-400 hover:bg-sky-500',
  },
}

export const ShareButton: React.FC<ShareButtonProps> = ({
  resourceType,
  resourceId,
  title,
  description,
  author,
  date,
  imageUrl,
  customUrl,
  variant = 'default',
  showCount = true,
  platforms = DEFAULT_PLATFORMS,
  onShare,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [stats, setStats] = useState<ShareStats | null>(null)
  const [shareInProgress, setShareInProgress] = useState<SharePlatform | null>(null)
  const [sharingConfig, setSharingConfig] = useState<SharingConfig | null>(null)

  // Fetch sharing config on mount (cached, non-blocking)
  useEffect(() => {
    fetchSharingConfig().then(setSharingConfig)
  }, [])

  // Filter platforms based on admin config
  const enabledPlatforms = useMemo(() => {
    if (!sharingConfig) return platforms
    const enabledMap: Record<string, boolean> = {
      linkedin: sharingConfig.linkedin_enabled,
      pinterest: sharingConfig.pinterest_enabled,
      email: sharingConfig.email_enabled,
      copy_link: sharingConfig.copy_link_enabled,
    }
    return platforms.filter((p) => enabledMap[p] !== false)
  }, [platforms, sharingConfig])

  // Respect global sharing toggles
  const shouldShow = !sharingConfig || (sharingConfig.sharing_enabled && sharingConfig.share_buttons_enabled)
  const shouldShowCounts = showCount && (!sharingConfig || sharingConfig.share_counts_enabled)

  // Fetch share statistics on mount
  useEffect(() => {
    const loadStats = async () => {
      try {
        const statsData = await getShareStats(resourceType, resourceId)
        setStats(statsData)
      } catch (error: unknown) {
        // Silently fail - share stats are non-critical
        console.debug('Share stats unavailable:', error)
      }
    }

    loadStats()
  }, [resourceType, resourceId])

  const handleShare = async (platform: SharePlatform) => {
    try {
      setShareInProgress(platform)
      setIsLoading(true)

      const resource = buildShareableResource(resourceType, resourceId, title, {
        description,
        author,
        date,
        imageUrl,
        customUrl,
      })

      const success = await shareResource(platform, resource)

      if (success) {
        toast.success(`Shared to ${PLATFORM_CONFIG[platform].label} successfully`)
        onShare?.(platform)

        // Update stats optimistically
        setStats(prev => {
          if (!prev) return prev
          return {
            ...prev,
            total_shares: prev.total_shares + 1,
            [`${platform}_shares` as keyof ShareStats]: ((prev[`${platform}_shares` as keyof ShareStats] as number) + 1) as number,
          } as ShareStats
        })
      } else {
        toast.error('Unable to share. Please try again.')
      }

      setIsOpen(false)
    } catch (error: unknown) {
      console.error('Share error:', error)
      toast.error('Unable to share. Please try again.')
    } finally {
      setShareInProgress(null)
      setIsLoading(false)
    }
  }

  // If sharing is disabled globally, render nothing
  if (!shouldShow) return null

  const totalShares = stats?.total_shares || 0

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
          aria-label="Share this item"
          aria-expanded={isOpen}
          disabled={isLoading}
        >
          <Share2 aria-hidden="true" className="w-5 h-5 text-earth-600 dark:text-earth-400" />
        </button>
        {shouldShowCounts && totalShares > 0 && (
          <span className="text-xs font-medium text-earth-600 dark:text-earth-400">{totalShares}</span>
        )}

        {isOpen && (
          <div className="absolute right-0 mt-2 bg-white dark:bg-earth-800 rounded-lg shadow-lg border border-earth-200 dark:border-earth-700 p-2 z-50 flex gap-1">
            {enabledPlatforms.map(platform => (
              <button
                key={platform}
                onClick={() => handleShare(platform)}
                disabled={isLoading || shareInProgress === platform}
                className={`p-2 rounded text-white ${PLATFORM_CONFIG[platform].color} transition-colors disabled:opacity-50`}
                title={PLATFORM_CONFIG[platform].label}
              >
                {PLATFORM_CONFIG[platform].icon}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="flex items-center gap-2">
        <Button
          onClick={() => setIsOpen(!isOpen)}
          variant={variant}
          disabled={isLoading}
          className="flex items-center gap-2"
        >
          <Share2 aria-hidden="true" className="w-4 h-4" />
          Share
          {shouldShowCounts && totalShares > 0 && (
            <span className="ml-1 inline-block bg-opacity-20 px-2 py-0.5 rounded text-sm font-medium">
              ({totalShares})
            </span>
          )}
        </Button>
      </div>

      {isOpen && (
        <div className="flex flex-wrap gap-2">
          {enabledPlatforms.map(platform => (
            <button
              key={platform}
              onClick={() => handleShare(platform)}
              disabled={isLoading || shareInProgress === platform}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                PLATFORM_CONFIG[platform].color
              }`}
              title={PLATFORM_CONFIG[platform].label}
            >
              {shareInProgress === platform ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                PLATFORM_CONFIG[platform].icon
              )}
              {PLATFORM_CONFIG[platform].label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default ShareButton
