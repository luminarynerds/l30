/**
 * Neurodivergent Settings Context
 * Provides in-app state management for neurodivergent accessibility preferences.
 */

import { createContext, useContext, useState, useCallback, useRef, useEffect, ReactNode } from 'react';
import type {
  NeurodivergentSettings,
  NeurodivergentSettingsContextType,
  SettingsPreset,
} from '../types/neurodivergent-settings';
import { DEFAULT_NEURODIVERGENT_SETTINGS, applyPresetToSettings } from '../lib/neurodivergent-presets';

const NeurodivergentSettingsContext = createContext<NeurodivergentSettingsContextType | undefined>(undefined);

interface NeurodivergentSettingsProviderProps {
  children: ReactNode;
}

export function NeurodivergentSettingsProvider({ children }: NeurodivergentSettingsProviderProps) {
  const [settings, setSettings] = useState<NeurodivergentSettings>(DEFAULT_NEURODIVERGENT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [quickSettingsVisible, setQuickSettingsVisible] = useState(false);

  // Use ref to avoid circular dependency in applyPreset callback
  const settingsRef = useRef(settings);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  const updateSettings = useCallback((updates: Partial<NeurodivergentSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...updates,
      lastModified: new Date().toISOString(),
    }));
  }, []);

  const updateCategory = useCallback(<K extends keyof NeurodivergentSettings>(
    category: K,
    updates: Partial<NeurodivergentSettings[K]>
  ) => {
    setSettings((prev) => ({
      ...prev,
      [category]: {
        ...(prev[category] as object),
        ...updates,
      },
      lastModified: new Date().toISOString(),
    }));
  }, []);

  const applyPreset = useCallback((preset: SettingsPreset) => {
    // Use ref to get current settings without circular dependency
    const newSettings = applyPresetToSettings(settingsRef.current, preset);
    setSettings(newSettings);
  }, []);

  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_NEURODIVERGENT_SETTINGS);
  }, []);

  const resetCategory = useCallback(<K extends keyof NeurodivergentSettings>(category: K) => {
    setSettings((prev) => ({
      ...prev,
      [category]: DEFAULT_NEURODIVERGENT_SETTINGS[category],
      lastModified: new Date().toISOString(),
    }));
  }, []);

  const exportSettings = useCallback(() => {
    return JSON.stringify(settings, null, 2);
  }, [settings]);

  const importSettings = useCallback((json: string): boolean => {
    try {
      const imported = JSON.parse(json);
      setSettings(imported);
      return true;
    } catch {
      return false;
    }
  }, []);

  const value: NeurodivergentSettingsContextType = {
    settings,
    updateSettings,
    updateCategory,
    applyPreset,
    resetToDefaults,
    resetCategory,
    exportSettings,
    importSettings,
    isSettingsOpen,
    setIsSettingsOpen,
    quickSettingsVisible,
    setQuickSettingsVisible,
  };

  return (
    <NeurodivergentSettingsContext.Provider value={value}>
      {children}
    </NeurodivergentSettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNeurodivergentSettings(): NeurodivergentSettingsContextType {
  const context = useContext(NeurodivergentSettingsContext);

  if (!context) {
    throw new Error(
      'useNeurodivergentSettings must be used within NeurodivergentSettingsProvider'
    );
  }

  return context;
}
