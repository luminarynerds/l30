import { useCallback, useMemo } from 'react'
import { usePreferences } from '../contexts/PreferencesContext'

interface UseThemeToggleReturn {
  isDark: boolean
  toggleTheme: () => void
}

/**
 * Hook to manage theme toggling
 * Handles system preference detection and theme updates
 *
 * @returns Object with isDark flag and toggleTheme function
 */
export function useThemeToggle(): UseThemeToggleReturn {
  const { preferences, updatePreferences } = usePreferences()

  // Determine if dark mode is active
  const isDark = useMemo(() => {
    return preferences.theme === 'dark' ||
      (preferences.theme === 'system' && typeof window !== 'undefined' &&
       window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [preferences.theme])

  // Toggle theme between light and dark
  const toggleTheme = useCallback(() => {
    updatePreferences({ theme: isDark ? 'light' : 'dark' })
  }, [isDark, updatePreferences])

  return { isDark, toggleTheme }
}
