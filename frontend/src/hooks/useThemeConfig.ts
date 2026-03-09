import { useMemo } from 'react'
import { themeConfig } from '../theme/theme-config'

/**
 * Hook to access theme configuration throughout the app.
 * Theme is resolved at build time via VITE_THEME env var.
 */
export const useThemeConfig = () => {
  return useMemo(() => themeConfig, [])
}

/**
 * Hook to check if a specific feature is enabled in the current theme.
 */
export const useThemeFeature = (featureName: keyof typeof themeConfig.features) => {
  const config = useThemeConfig()
  return config.features[featureName]
}

/**
 * Hook for accessing theme metadata.
 */
export const useThemeMetadata = () => {
  const config = useThemeConfig()
  return {
    name: config.name,
    shortName: config.shortName,
    domain: config.domain,
    footerBrand: config.footerBrand,
  }
}

export default useThemeConfig
