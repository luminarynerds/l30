import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import api from '../api/api';

export interface UserPreferences {
  id: number;
  user_id: number;
  theme: 'light' | 'dark' | 'system';
  font_size: 'small' | 'medium' | 'large';
  dyslexia_font: boolean;
  reduced_motion: boolean;
  high_contrast: boolean;
  focus_mode: 'balanced' | 'quick_scan' | 'deep_dive';
  hide_streaks: boolean;
  hide_gamification: boolean;
  preferred_content_variant: string;
  // Dashboard layout customization
  dashboard_layout: Record<string, any>;
  sidebar_collapsed: boolean;
  compact_mode: boolean;
  // Favorite actions and shortcuts
  favorite_actions: any[];
  action_shortcuts: Record<string, string>;
  // Notification preferences
  notification_preferences: Record<string, any>;
  email_digests_enabled: boolean;
  digest_frequency: 'daily' | 'weekly' | 'monthly';
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  // Workflow and productivity settings
  workflow_templates: any[];
  default_list_view: 'grid' | 'list' | 'card';
  auto_expand_details: boolean;
  keyboard_shortcuts_enabled: boolean;
  search_filters_saved: Record<string, any>;
  // Productivity settings
  focus_timer_duration: number;
  break_duration: number;
  enable_focus_timer: boolean;
  enable_break_reminders: boolean;
}

interface PreferencesContextType {
  preferences: UserPreferences;
  loading: boolean;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  refreshPreferences: () => Promise<void>;
}

const defaultPreferences: UserPreferences = {
  id: 0,
  user_id: 0,
  theme: 'system',
  font_size: 'medium',
  dyslexia_font: false,
  reduced_motion: false,
  high_contrast: false,
  focus_mode: 'balanced',
  hide_streaks: false,
  hide_gamification: false,
  preferred_content_variant: 'default',
  // Dashboard layout customization
  dashboard_layout: {},
  sidebar_collapsed: false,
  compact_mode: false,
  // Favorite actions and shortcuts
  favorite_actions: [],
  action_shortcuts: {},
  // Notification preferences
  notification_preferences: {},
  email_digests_enabled: true,
  digest_frequency: 'daily',
  quiet_hours_start: undefined,
  quiet_hours_end: undefined,
  // Workflow and productivity settings
  workflow_templates: [],
  default_list_view: 'grid',
  auto_expand_details: false,
  keyboard_shortcuts_enabled: true,
  search_filters_saved: {},
  // Productivity settings
  focus_timer_duration: 25,
  break_duration: 5,
  enable_focus_timer: false,
  enable_break_reminders: false,
};

const PreferencesContext = createContext<PreferencesContextType>({
  preferences: defaultPreferences,
  loading: false,
  updatePreferences: async () => {},
  refreshPreferences: async () => {},
});

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    // Security note: User preferences are stored in localStorage for persistence across sessions.
    // This is a deliberate tradeoff - these preferences (theme, font size, accessibility settings)
    // are non-sensitive UI settings that don't contain PII or auth tokens. The benefit of
    // instant preference loading on page load outweighs the XSS risk for this non-sensitive data.
    // Auth tokens are stored in memory only (see AuthContext) for security.
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('lsc-preferences');
      if (stored) {
        try {
          return { ...defaultPreferences, ...JSON.parse(stored) };
        } catch {
          return defaultPreferences;
        }
      }
    }
    return defaultPreferences;
  });
  const [loading, setLoading] = useState(false);

  const refreshPreferences = useCallback(async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    try {
      const data = await api.get('/api/v1/learning/preferences');
      setPreferences(data);
    } catch {
      // Keep current preferences if API fails
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshPreferences();
    }
  }, [isAuthenticated, refreshPreferences]);

  // Apply preferences to document
  useEffect(() => {
    const root = document.documentElement;
    
    // Theme
    const isDark = preferences.theme === 'dark' || 
        (preferences.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Font size
    const fontSizes: Record<string, string> = { small: '14px', medium: '16px', large: '18px' };
    root.style.fontSize = fontSizes[preferences.font_size] || '16px';

    // Dyslexia font
    root.classList.toggle('dyslexia-font', preferences.dyslexia_font);

    // Reduced motion
    root.classList.toggle('reduce-motion', preferences.reduced_motion);

    // High contrast
    root.classList.toggle('high-contrast', preferences.high_contrast);

    // Focus mode
    root.classList.remove('focus-quick-scan', 'focus-deep-dive');
    if (preferences.focus_mode === 'quick_scan') {
      root.classList.add('focus-quick-scan');
    } else if (preferences.focus_mode === 'deep_dive') {
      root.classList.add('focus-deep-dive');
    }

    // Save to localStorage for persistence
    localStorage.setItem('lsc-preferences', JSON.stringify(preferences));

  }, [preferences]);

  // Listen for system theme changes
  useEffect(() => {
    if (preferences.theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const root = document.documentElement;
      if (mediaQuery.matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [preferences.theme]);

  const updatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    // Save previous state for rollback
    const previousPrefs = preferences;

    // Optimistically update local state
    const newPrefs = { ...preferences, ...updates };
    setPreferences(newPrefs);

    if (isAuthenticated) {
      try {
        const data = await api.put('/api/v1/learning/preferences', updates);
        setPreferences(data);
      } catch (error: unknown) {
        // Rollback on error
        setPreferences(previousPrefs);
        throw error;
      }
    }
  }, [isAuthenticated, preferences]);

  return (
    <PreferencesContext.Provider value={{ preferences, loading, updatePreferences, refreshPreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
