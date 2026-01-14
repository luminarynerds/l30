/**
 * useBranding stub hook
 */

export interface BrandingColors {
  primary: string
  primary_light: string
  primary_dark: string
  background: string
  surface: string
  text: string
  text_muted: string
}

export function useBranding() {
  const colors: BrandingColors = {
    primary: '#d97706',
    primary_light: '#fbbf24',
    primary_dark: '#b45309',
    background: '#fefce8',
    surface: '#ffffff',
    text: '#292524',
    text_muted: '#78716c',
  }

  return { colors }
}
