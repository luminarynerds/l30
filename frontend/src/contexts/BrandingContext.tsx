/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react'
import { fetchApi } from '@/lib/api-client'
import { hexToRgb, hexToHsl, hslToRgbStr, lightenForDarkMode } from '@/lib/colors'

/**
 * Observe the .dark class on <html> so the branding palette can re-apply
 * when theme changes. Reading DOM state directly (rather than useThemeToggle)
 * keeps BrandingProvider decoupled from AccessibilityProvider, which lets
 * isolated tests mount BrandingProvider alone.
 */
function useIsDarkClass(): boolean {
  const [isDark, setIsDark] = useState(
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  )
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const update = () => setIsDark(root.classList.contains('dark'))
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return isDark
}

export interface Branding {
  library_name: string
  library_short_name: string
  domain: string
  contact_email: string
  privacy_email: string
  indie_email: string
  giving_email: string
  events_email: string
  print_email: string
  makerspace_email: string
  phone: string
  address_line1: string
  address_line2: string
  city: string
  state: string
  zip_code: string
  primary_color: string
  accent_color: string
  card_prefix: string
  product_name: string
  product_tagline: string
  hero_title: string
  hero_subtitle: string
  tagline: string
  is_demo: boolean
  bluesky_url: string
  mastodon_url: string
  seasonal_callout_active: boolean
}

interface BrandingContextType {
  branding: Branding
  loading: boolean
  setupComplete: boolean
  hasAdmin: boolean
  refetch: () => Promise<void>
}

const DEFAULT_BRANDING: Branding = {
  library_name: 'Library',
  library_short_name: '',
  domain: '',
  contact_email: '',
  privacy_email: '',
  indie_email: '',
  giving_email: '',
  events_email: '',
  print_email: '',
  makerspace_email: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  zip_code: '',
  primary_color: '#8B5E5E',
  accent_color: '#D49898',
  card_prefix: '',
  product_name: '',
  product_tagline: '',
  hero_title: '',
  hero_subtitle: 'You belong here.',
  tagline: '',
  is_demo: false,
  bluesky_url: '',
  mastodon_url: '',
  seasonal_callout_active: false,
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined)

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<Branding>(DEFAULT_BRANDING)
  const [loading, setLoading] = useState(true)
  const [setupComplete, setSetupComplete] = useState(true)
  const [hasAdmin, setHasAdmin] = useState(true)
  const isDark = useIsDarkClass()

  const fetchBranding = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetchApi<Branding>('/branding')
      setBranding({ ...DEFAULT_BRANDING, ...response })
    } catch (_err) {
      // Fall back to defaults -- branding endpoint may not be available yet
      setBranding(DEFAULT_BRANDING)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBranding()
  }, [fetchBranding])

  useEffect(() => {
    fetchApi<{ setup_complete: boolean; has_admin: boolean }>('/branding/setup-status')
      .then(data => {
        setSetupComplete(data.setup_complete)
        setHasAdmin(data.has_admin)
      })
      .catch(() => {
        setSetupComplete(true)
        setHasAdmin(true)
      })
  }, [])

  useEffect(() => {
    if (!branding.primary_color) return
    // In dark mode, lift mid-luminance brand colors so text-on-bg clears WCAG AA
    // against the dark surface (~#1e1a24). Light-mode keeps raw brand colors.
    const effectivePrimary = isDark ? lightenForDarkMode(branding.primary_color) : branding.primary_color
    const effectiveAccent = isDark ? lightenForDarkMode(branding.accent_color) : branding.accent_color

    const deriveShades = (hex: string): Record<number, string> => {
      const [h, s] = hexToHsl(hex)
      return {
        50: hslToRgbStr(h, Math.max(s * 0.3, 8), 96),
        100: hslToRgbStr(h, Math.max(s * 0.4, 12), 88),
        200: hslToRgbStr(h, Math.max(s * 0.5, 16), 78),
        300: hslToRgbStr(h, s * 0.7, 60),
        400: hslToRgbStr(h, s * 0.8, 50),
        500: hslToRgbStr(h, s, 44),
        600: hslToRgbStr(h, s, 35),
        700: hslToRgbStr(h, s, 28),
        800: hslToRgbStr(h, s, 22),
        900: hslToRgbStr(h, s, 16),
      }
    }
    const root = document.documentElement
    root.style.setProperty('--accent-rose', effectivePrimary)
    root.style.setProperty('--accent-rose-rgb', hexToRgb(effectivePrimary))
    root.style.setProperty('--accent-rose-light', effectiveAccent)
    root.style.setProperty('--accent-rose-light-rgb', hexToRgb(effectiveAccent))
    const shades = deriveShades(effectiveAccent)
    for (const [shade, rgb] of Object.entries(shades)) {
      root.style.setProperty(`--accent-${shade}-rgb`, rgb)
    }
  }, [branding.primary_color, branding.accent_color, isDark])

  const contextValue = useMemo(() => ({
    branding,
    loading,
    setupComplete,
    hasAdmin,
    refetch: fetchBranding,
  }), [branding, loading, setupComplete, hasAdmin, fetchBranding])

  return (
    <BrandingContext.Provider value={contextValue}>
      {children}
    </BrandingContext.Provider>
  )
}

export function useBranding(): Branding {
  const context = useContext(BrandingContext)
  if (!context) {
    throw new Error('useBranding must be used within BrandingProvider')
  }
  return context.branding
}

export function useBrandingContext(): BrandingContextType {
  const context = useContext(BrandingContext)
  if (!context) {
    throw new Error('useBrandingContext must be used within BrandingProvider')
  }
  return context
}
