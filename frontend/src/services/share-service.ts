/**
 * Social sharing utilities for generating share URLs and tracking shares
 */

import { fetchApi, getErrorMessage } from '@/lib/api-client'

export type SharePlatform = 'facebook' | 'twitter' | 'linkedin' | 'reddit' | 'email' | 'copy_link' | 'whatsapp' | 'telegram'
export type ShareableResourceType = 'book' | 'event' | 'reading_list' | 'author_profile' | 'staff_pick'

export interface ShareableResource {
  type: ShareableResourceType
  id: number
  title: string
  description?: string
  author?: string
  date?: string
  url: string
  imageUrl?: string
}

export interface ShareStats {
  resource_type: ShareableResourceType
  resource_id: number
  total_shares: number
  facebook_shares: number
  twitter_shares: number
  linkedin_shares: number
  reddit_shares: number
  email_shares: number
  copy_link_shares: number
  whatsapp_shares: number
  telegram_shares: number
  last_shared_at: string | null
}

/**
 * Generate URL-encoded text for sharing
 */
function encodeShareText(text: string): string {
  return encodeURIComponent(text)
}

/**
 * Generate a Facebook share URL
 */
export function generateFacebookShareUrl(resource: ShareableResource): string {
  const baseUrl = 'https://www.facebook.com/sharer/sharer.php'
  const params = new URLSearchParams({
    u: resource.url,
    quote: generateShareText(resource),
  })
  return `${baseUrl}?${params.toString()}`
}

/**
 * Generate a Twitter share URL
 */
export function generateTwitterShareUrl(resource: ShareableResource): string {
  const baseUrl = 'https://twitter.com/intent/tweet'
  const text = generateShareText(resource)
  const params = new URLSearchParams({
    text: text,
    url: resource.url,
    hashtags: 'LSCLibrary',
  })
  return `${baseUrl}?${params.toString()}`
}

/**
 * Generate a LinkedIn share URL
 */
export function generateLinkedInShareUrl(resource: ShareableResource): string {
  const baseUrl = 'https://www.linkedin.com/sharing/share-offsite/'
  const params = new URLSearchParams({
    url: resource.url,
  })
  return `${baseUrl}?${params.toString()}`
}

/**
 * Generate a Reddit share URL
 */
export function generateRedditShareUrl(resource: ShareableResource): string {
  const baseUrl = 'https://reddit.com/submit'
  const params = new URLSearchParams({
    url: resource.url,
    title: resource.title,
  })
  return `${baseUrl}?${params.toString()}`
}

/**
 * Generate an email share URL
 */
export function generateEmailShareUrl(resource: ShareableResource): string {
  const subject = encodeURIComponent(`Check out: ${resource.title}`)
  const body = encodeURIComponent(`${generateShareText(resource)}\n\n${resource.url}`)
  return `mailto:?subject=${subject}&body=${body}`
}

/**
 * Generate a WhatsApp share URL
 */
export function generateWhatsAppShareUrl(resource: ShareableResource): string {
  const baseUrl = 'https://wa.me/'
  const text = encodeURIComponent(`${generateShareText(resource)}\n${resource.url}`)
  return `${baseUrl}?text=${text}`
}

/**
 * Generate a Telegram share URL
 */
export function generateTelegramShareUrl(resource: ShareableResource): string {
  const baseUrl = 'https://t.me/share/url'
  const params = new URLSearchParams({
    url: resource.url,
    text: generateShareText(resource),
  })
  return `${baseUrl}?${params.toString()}`
}

/**
 * Generate appropriate share text based on resource type
 */
function generateShareText(resource: ShareableResource): string {
  switch (resource.type) {
    case 'book':
      return `Check out "${resource.title}"${resource.author ? ` by ${resource.author}` : ''} on Little Schitt Creek Library${resource.description ? `: ${resource.description}` : ''}`

    case 'event':
      return `Join "${resource.title}" at Little Schitt Creek Library${resource.date ? ` on ${resource.date}` : ''}${resource.description ? `: ${resource.description}` : ''}`

    case 'reading_list':
      return `Check out this reading list: "${resource.title}"${resource.description ? ` - ${resource.description}` : ''} on Little Schitt Creek Library`

    case 'author_profile':
      return `Discover author "${resource.title}" on Little Schitt Creek Library${resource.description ? `: ${resource.description}` : ''}`

    case 'staff_pick':
      return `Staff pick: "${resource.title}"${resource.description ? ` - ${resource.description}` : ''} on Little Schitt Creek Library`

    default:
      return `Check this out on Little Schitt Creek Library: ${resource.title}`
  }
}

/**
 * Get the share URL for a specific platform
 */
export function getShareUrl(platform: SharePlatform, resource: ShareableResource): string {
  switch (platform) {
    case 'facebook':
      return generateFacebookShareUrl(resource)
    case 'twitter':
      return generateTwitterShareUrl(resource)
    case 'linkedin':
      return generateLinkedInShareUrl(resource)
    case 'reddit':
      return generateRedditShareUrl(resource)
    case 'email':
      return generateEmailShareUrl(resource)
    case 'whatsapp':
      return generateWhatsAppShareUrl(resource)
    case 'telegram':
      return generateTelegramShareUrl(resource)
    case 'copy_link':
      return resource.url
    default:
      return resource.url
  }
}

/**
 * Open a share URL in a new window (for social media)
 */
export function openShareWindow(url: string, platform: SharePlatform, title: string = 'Share'): Window | null {
  // Use default dimensions for social media share windows
  const width = 600
  const height = 400
  const left = (window.innerWidth - width) / 2
  const top = (window.innerHeight - height) / 2

  // Email doesn't need a window
  if (platform === 'email') {
    window.location.href = url
    return null
  }

  return window.open(
    url,
    `share-${platform}`,
    `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  )
}

/**
 * Copy share URL to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    // Use modern Clipboard API if available
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }

    // Fallback for older browsers
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.style.position = 'fixed'
    textArea.style.left = '-999999px'
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    const success = document.execCommand('copy')
    document.body.removeChild(textArea)
    return success
  } catch (error: unknown) {
    console.error('Failed to copy to clipboard:', getErrorMessage(error, 'Clipboard error'))
    return false
  }
}

/**
 * Track a share event on the backend
 */
export async function trackShare(
  resourceType: ShareableResourceType,
  resourceId: number,
  platform: SharePlatform
): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetchApi<Response>('/v1/sharing/track', {
      method: 'POST',
      body: JSON.stringify({
        resource_type: resourceType,
        resource_id: resourceId,
        platform: platform,
      }),
    })

    if (!response.ok) {
      throw new Error(`Failed to track share: ${response.statusText}`)
    }

    return await response.json()
  } catch (error: unknown) {
    // Log error for debugging - propagate it so callers can handle tracking failures
    const errorMsg = getErrorMessage(error, 'Failed to track share')
    console.error('Error tracking share:', errorMsg)

    // Throw the error so calling code can decide whether to ignore it
    // (e.g., for analytics tracking that shouldn't block UI)
    throw new Error(errorMsg)
  }
}

/**
 * Get share statistics for a resource
 */
export async function getShareStats(
  resourceType: ShareableResourceType,
  resourceId: number
): Promise<ShareStats | null> {
  try {
    const response = await fetchApi<Response>(
      `/sharing/stats/${resourceType}/${resourceId}`,
      { method: 'GET' }
    )

    if (!response.ok) {
      return null
    }

    return await response.json()
  } catch (error: unknown) {
    console.error('Error fetching share stats:', getErrorMessage(error, 'Failed to fetch share stats'))
    return null
  }
}

/**
 * Share a resource and track the action
 */
export async function shareResource(
  platform: SharePlatform,
  resource: ShareableResource
): Promise<boolean> {
  // Track the share in the background (don't wait for it)
  trackShare(resource.type, resource.id, platform).catch(error => {
    console.error('Failed to track share event:', getErrorMessage(error, 'Failed to track share'))
  })

  // Get the share URL
  const shareUrl = getShareUrl(platform, resource)

  // Open share window or copy to clipboard
  if (platform === 'copy_link') {
    return await copyToClipboard(shareUrl)
  } else if (platform === 'email') {
    window.location.href = shareUrl
    return true
  } else {
    openShareWindow(shareUrl, platform, resource.title)
    return true
  }
}

/**
 * Get the current page URL
 */
export function getCurrentPageUrl(): string {
  return window.location.href
}

/**
 * Build a complete shareable resource from page data
 */
export function buildShareableResource(
  type: ShareableResourceType,
  id: number,
  title: string,
  options?: {
    description?: string
    author?: string
    date?: string
    imageUrl?: string
    customUrl?: string
  }
): ShareableResource {
  return {
    type,
    id,
    title,
    description: options?.description,
    author: options?.author,
    date: options?.date,
    imageUrl: options?.imageUrl,
    url: options?.customUrl || getCurrentPageUrl(),
  }
}
