/**
 * Language Switcher Component
 * Allows users to change the interface language
 */

import { Language } from '../i18n/translations'

// Only English available — hide switcher when single language
const ALL_LANGUAGES: Language[] = ['en']

interface LanguageSwitcherProps {
  inline?: boolean
}

export default function LanguageSwitcher(_props: LanguageSwitcherProps) {
  // Don't render switcher when only one language is available
  if (ALL_LANGUAGES.length <= 1) return null

  // When multiple languages are added in the future, implement the full
  // language dropdown UI here.
  return null
}
