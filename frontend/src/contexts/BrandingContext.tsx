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
  phone: string
  address_line1: string
  address_line2: string
  primary_color: string
  accent_color: string
  card_prefix: string
  product_name: string
  product_tagline: string
}

interface BrandingContextType {
  branding: Branding
  loading: boolean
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
  phone: '',
  address_line1: '',
  address_line2: '',
  primary_color: '#E89B44',
  accent_color: '#8B5E5E',
  card_prefix: '',
  product_name: '',
  product_tagline: '',
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined)

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<Branding>(DEFAULT_BRANDING)
  const [loading, setLoading] = useState(true)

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

  const contextValue = useMemo(() => ({
    branding,
    loading,
    refetch: fetchBranding,
  }), [branding, loading, fetchBranding])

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
