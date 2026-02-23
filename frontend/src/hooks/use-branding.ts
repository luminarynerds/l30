import { useEffect, useMemo, useState } from 'react'
import { getWhiteLabelByDomain, type ConsortiumWhiteLabel } from '@/api/consortium-api'

export interface BrandingColors {
  primary: string
  primary_light: string
  primary_dark: string
  background: string
  surface: string
  text: string
  text_muted: string
}

const DEFAULT_COLORS: BrandingColors = {
  primary: '#d97706',
  primary_light: '#fbbf24',
  primary_dark: '#b45309',
  background: '#fefce8',
  surface: '#ffffff',
  text: '#292524',
  text_muted: '#78716c',
}

function normalizeHex(color: string | null | undefined): string | null {
  if (!color) return null

  const trimmed = color.trim()
  if (!trimmed) return null

  const prefixed = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  const validHex = /^#([0-9A-F]{3}|[0-9A-F]{6})$/i.test(prefixed)

  return validHex ? prefixed : null
}

function resolveColors(config: ConsortiumWhiteLabel | null): BrandingColors {
  return {
    ...DEFAULT_COLORS,
    primary: normalizeHex(config?.primary_color) ?? DEFAULT_COLORS.primary,
    primary_light: normalizeHex(config?.secondary_color) ?? DEFAULT_COLORS.primary_light,
    primary_dark: normalizeHex(config?.accent_color) ?? DEFAULT_COLORS.primary_dark,
    background: normalizeHex(config?.background_color) ?? DEFAULT_COLORS.background,
    surface: DEFAULT_COLORS.surface,
    text: normalizeHex(config?.text_color) ?? DEFAULT_COLORS.text,
    text_muted: DEFAULT_COLORS.text_muted,
  }
}

/**
 * Resolve branding colors from tenant white-label config.
 * Falls back to defaults when the tenant has no config or fetch fails.
 */
export function useBranding() {
  const [tenantBranding, setTenantBranding] = useState<ConsortiumWhiteLabel | null>(null)

  useEffect(() => {
    let active = true

    if (typeof window === 'undefined' || !window.location?.hostname) {
      return () => {
        active = false
      }
    }

    void getWhiteLabelByDomain(window.location.hostname)
      .then((config) => {
        if (active) {
          setTenantBranding(config)
        }
      })
      .catch(() => {
        if (active) {
          setTenantBranding(null)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const colors = useMemo(() => resolveColors(tenantBranding), [tenantBranding])

  return { colors }
}

export { DEFAULT_COLORS, normalizeHex, resolveColors }
