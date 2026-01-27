/**
 * i18n configuration
 * Contains language settings and utility functions
 */

// Languages that use right-to-left (RTL) text direction
export const RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur']

/**
 * Check if a language uses RTL text direction
 */
export function isRTLLanguage(lang: string): boolean {
  return RTL_LANGUAGES.includes(lang)
}

const config = {
  RTL_LANGUAGES,
  isRTLLanguage,
}

export default config
