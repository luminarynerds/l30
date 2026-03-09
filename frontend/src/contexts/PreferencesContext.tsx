import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { useTranslation } from '@/i18n'
import { useAuth } from './AuthContext';
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility';
import api from '../api/api';
import { API_BASE } from '@/api/types'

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
  quiet_hours_start?: string | undefined;
  quiet_hours_end?: string | undefined;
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
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth();
  const { updateSetting } = useAccessibility();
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
      const data = await api.get(`${API_BASE}/learning/preferences`);
      setPreferences(data as UserPreferences);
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

  // Sync accessibility-related preferences to UnifiedAccessibilityContext.
  // DOM class application (dyslexia-font, high-contrast, reduce-motion) is managed
  // exclusively by cssApplicator.ts via UnifiedAccessibilityProvider. We bridge
  // the two systems here so that API-loaded preferences are reflected in the DOM.
  const prevSyncRef = useRef({ dyslexia_font: preferences.dyslexia_font, high_contrast: preferences.high_contrast, reduced_motion: preferences.reduced_motion, font_size: preferences.font_size });
  useEffect(() => {
    const prev = prevSyncRef.current;
    if (prev.dyslexia_font !== preferences.dyslexia_font) {
      updateSetting('dyslexiaFont', preferences.dyslexia_font);
    }
    if (prev.high_contrast !== preferences.high_contrast) {
      updateSetting('highContrast', preferences.high_contrast);
    }
    if (prev.reduced_motion !== preferences.reduced_motion) {
      updateSetting('reduceMotion', preferences.reduced_motion);
    }
    if (prev.font_size !== preferences.font_size) {
      const fontSizeMap = { small: 'normal', medium: 'normal', large: 'large' } as const;
      updateSetting('fontSize', fontSizeMap[preferences.font_size] || 'normal');
    }
    prevSyncRef.current = { dyslexia_font: preferences.dyslexia_font, high_contrast: preferences.high_contrast, reduced_motion: preferences.reduced_motion, font_size: preferences.font_size };
  }, [preferences.dyslexia_font, preferences.high_contrast, preferences.reduced_motion, preferences.font_size, updateSetting]);

  // NOTE: Accessibility DOM classes (dyslexia-font, high-contrast, reduce-motion, font-size)
  // are managed exclusively by cssApplicator.ts via UnifiedAccessibilityProvider.
  // The sync bridge above (updateSetting calls) forwards preferences to that system.

  // Persist preferences to localStorage
  useEffect(() => {
    localStorage.setItem('lsc-preferences', JSON.stringify(preferences));
  }, [preferences]);

  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const updatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    // Save previous state for rollback (use ref to avoid stale closure)
    const previousPrefs = preferencesRef.current;

    // Optimistically update local state
    const newPrefs = { ...previousPrefs, ...updates };
    setPreferences(newPrefs);

    if (isAuthenticated) {
      try {
        const data = await api.put(`${API_BASE}/learning/preferences`, updates);
        setPreferences(data as UserPreferences);
      } catch (error: unknown) {
        // Rollback on error
        setPreferences(previousPrefs);
        throw error;
      }
    }
  }, [isAuthenticated]);

  return (
    <PreferencesContext.Provider value={{ preferences, loading, updatePreferences, refreshPreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}