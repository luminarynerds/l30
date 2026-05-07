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
  primary_color: '#E89B44',
  accent_color: '#8B5E5E',
  card_prefix: '',
  product_name: '',
  product_tagline: '',
  hero_title: '',
  hero_subtitle: 'You belong here.',
  tagline: '',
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
    const root = document.documentElement
    root.style.setProperty('--accent-orange', branding.primary_color)
    root.style.setProperty('--accent-orange-rgb', hexToRgb(branding.primary_color))
    root.style.setProperty('--accent-orange-light', branding.accent_color)
    root.style.setProperty('--accent-orange-light-rgb', hexToRgb(branding.accent_color))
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
