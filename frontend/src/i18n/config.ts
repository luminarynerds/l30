/**
 * i18n config stub
 */

export const RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur']

export function isRTLLanguage(lang: string): boolean {
  return RTL_LANGUAGES.includes(lang)
}

const config = {
  RTL_LANGUAGES,
  isRTLLanguage,
  language: 'en',
  changeLanguage: async (lang: string) => {
    console.log('changeLanguage stub called', lang)
    return Promise.resolve()
  },
}

export default config
