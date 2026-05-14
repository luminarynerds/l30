/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react'
import { fetchApi } from '@/lib/api-client'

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
    const hexToRgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return `${r} ${g} ${b}`
    }
    const hexToHsl = (hex: string): [number, number, number] => {
      const r = parseInt(hex.slice(1, 3), 16) / 255
      const g = parseInt(hex.slice(3, 5), 16) / 255
      const b = parseInt(hex.slice(5, 7), 16) / 255
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const l = (max + min) / 2
      if (max === min) return [0, 0, l * 100]
      const d = max - min
      const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      let h = 0
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
      else if (max === g) h = ((b - r) / d + 2) / 6
      else h = ((r - g) / d + 4) / 6
      return [h * 360, s * 100, l * 100]
    }
    const hslToRgbStr = (h: number, s: number, l: number): string => {
      const s1 = s / 100, l1 = l / 100
      const c = (1 - Math.abs(2 * l1 - 1)) * s1
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
      const m = l1 - c / 2
      let r = 0, g = 0, b = 0
      if (h < 60) { r = c; g = x }
      else if (h < 120) { r = x; g = c }
      else if (h < 180) { g = c; b = x }
      else if (h < 240) { g = x; b = c }
      else if (h < 300) { r = x; b = c }
      else { r = c; b = x }
      return `${Math.round((r + m) * 255)} ${Math.round((g + m) * 255)} ${Math.round((b + m) * 255)}`
    }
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
    root.style.setProperty('--accent-rose', branding.primary_color)
    root.style.setProperty('--accent-rose-rgb', hexToRgb(branding.primary_color))
    root.style.setProperty('--accent-rose-light', branding.accent_color)
    root.style.setProperty('--accent-rose-light-rgb', hexToRgb(branding.accent_color))
    const shades = deriveShades(branding.accent_color)
    for (const [shade, rgb] of Object.entries(shades)) {
      root.style.setProperty(`--accent-${shade}-rgb`, rgb)
    }
  }, [branding.primary_color, branding.accent_color])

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
