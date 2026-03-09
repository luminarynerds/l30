/**
 * Theme configuration - resolved at build time via VITE_THEME env var.
 *
 * Usage:
 *   VITE_THEME=lsc vite build   → warm, light, terra cotta
 *   Default: lsc (Little Schitt Creek)
 */

const THEME = (import.meta.env.VITE_THEME || 'lsc') as 'lsc'

export interface ThemeConfig {
  id: 'lsc'
  name: string
  shortName: string
  subtitle: string
  domain: string
  defaultColorScheme: 'light' | 'dark'
  searchPlaceholder: string
  footerBrand: string
  socialLinks: {
    bluesky: string
    mastodon: string
    email: string
  }
  fonts: {
    sans: string
    serif: string
    mono: string
  }
  features: {
    communityPulse: boolean
    heroShimmer: boolean
    serifHeadings: boolean
    sharpCorners: boolean
    colorRemapping: boolean
  }
}

const themes: Record<'lsc', ThemeConfig> = {
  lsc: {
    id: 'lsc',
    name: 'Little Schitt Creek Regional Library',
    shortName: 'Little Schitt Creek',
    subtitle: 'Regional Library',
    domain: 'littleschitt.com',
    defaultColorScheme: 'light',
    searchPlaceholder: 'Search for a book, author, or movie...',
    footerBrand: 'Little Schitt Creek Regional Library',
    socialLinks: {
      bluesky: 'https://bsky.app/profile/littleschitt.com',
      mastodon: 'https://mastodon.social/@littleschitt',
      email: 'mailto:howdy@littleschitt.com',
    },
    fonts: {
      sans: '"Instrument Sans", system-ui, -apple-system, sans-serif',
      serif: '"Instrument Sans", system-ui, -apple-system, sans-serif',
      mono: '"IBM Plex Mono", ui-monospace, monospace',
    },
    features: {
      communityPulse: false,
      heroShimmer: true,
      serifHeadings: false,
      sharpCorners: true,
      colorRemapping: true,
    },
  },
}

export const themeConfig = themes[THEME]
export const isLSC = THEME === 'lsc'
export type ThemeId = 'lsc'
