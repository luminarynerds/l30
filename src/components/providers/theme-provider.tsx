"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  getUserPreferences,
  updateTheme as updateThemeAction,
  updateFontSize as updateFontSizeAction,
  updateAccessibilitySettings,
  type Theme,
  type FontSize,
  type FocusMode,
  type BackgroundSound,
} from "@/app/actions/preferences";

type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  reducedMotion: boolean;
  setReducedMotion: (enabled: boolean) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  hideStreak: boolean;
  setHideStreak: (enabled: boolean) => void;
  focusMode: FocusMode;
  setFocusMode: (mode: FocusMode) => void;
  dyslexiaFont: boolean;
  setDyslexiaFont: (enabled: boolean) => void;
  backgroundSound: BackgroundSound;
  setBackgroundSound: (sound: BackgroundSound) => void;
  sessionTimerMinutes: number;
  setSessionTimerMinutes: (minutes: number) => void;
  isLoading: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = "liblearn-preferences";

type StoredPreferences = {
  theme: Theme;
  fontSize: FontSize;
  reducedMotion: boolean;
  highContrast: boolean;
  hideStreak: boolean;
  focusMode: FocusMode;
  dyslexiaFont: boolean;
  backgroundSound: BackgroundSound;
  sessionTimerMinutes: number;
};

const defaultPreferences: StoredPreferences = {
  theme: "system",
  fontSize: "medium",
  reducedMotion: false,
  highContrast: false,
  hideStreak: false,
  focusMode: "default",
  dyslexiaFont: false,
  backgroundSound: "off",
  sessionTimerMinutes: 25,
};

const fontSizeValues: Record<FontSize, string> = {
  small: "14px",
  medium: "16px",
  large: "18px",
};

function getStoredPreferences(): StoredPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...defaultPreferences, ...JSON.parse(stored) } : null;
  } catch {
    return null;
  }
}

function storePreferences(prefs: StoredPreferences): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function applyTheme(theme: Theme): void {
  if (typeof window === "undefined") return;

  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (isDark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

function applyFontSize(size: FontSize): void {
  if (typeof window === "undefined") return;
  document.documentElement.setAttribute("data-font-size", size);
}

function applyAccessibility(reducedMotion: boolean, highContrast: boolean): void {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-reduced-motion", String(reducedMotion));
  root.setAttribute("data-high-contrast", String(highContrast));
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] =
    useState<StoredPreferences>(defaultPreferences);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = getStoredPreferences();
    if (stored) {
      setPreferences(stored);
      applyTheme(stored.theme);
      applyFontSize(stored.fontSize);
      applyAccessibility(stored.reducedMotion, stored.highContrast);
    }

    getUserPreferences()
      .then((serverPrefs) => {
        if (serverPrefs) {
          setIsAuthenticated(true);
      const prefs: StoredPreferences = {
        theme: serverPrefs.theme,
        fontSize: serverPrefs.fontSize,
        reducedMotion: serverPrefs.reducedMotion,
        highContrast: serverPrefs.highContrast,
        hideStreak: serverPrefs.hideStreak,
        focusMode: serverPrefs.focusMode,
        dyslexiaFont: serverPrefs.dyslexiaFont,
        backgroundSound: serverPrefs.backgroundSound,
        sessionTimerMinutes: serverPrefs.sessionTimerMinutes,
      };
      setPreferences(prefs);
          storePreferences(prefs);
          applyTheme(prefs.theme);
          applyFontSize(prefs.fontSize);
          applyAccessibility(prefs.reducedMotion, prefs.highContrast);
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    if (preferences.theme !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => applyTheme("system");

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [preferences.theme]);

  const setTheme = useCallback(
    (theme: Theme) => {
      const newPrefs = { ...preferences, theme };
      setPreferences(newPrefs);
      storePreferences(newPrefs);
      applyTheme(theme);

      if (isAuthenticated) {
        updateThemeAction(theme);
      }
    },
    [preferences, isAuthenticated]
  );

  const setFontSize = useCallback(
    (fontSize: FontSize) => {
      const newPrefs = { ...preferences, fontSize };
      setPreferences(newPrefs);
      storePreferences(newPrefs);
      applyFontSize(fontSize);

      if (isAuthenticated) {
        updateFontSizeAction(fontSize);
      }
    },
    [preferences, isAuthenticated]
  );

  const setReducedMotion = useCallback(
    (reducedMotion: boolean) => {
      const newPrefs = { ...preferences, reducedMotion };
      setPreferences(newPrefs);
      storePreferences(newPrefs);
      applyAccessibility(reducedMotion, preferences.highContrast);

      if (isAuthenticated) {
        updateAccessibilitySettings({ reducedMotion });
      }
    },
    [preferences, isAuthenticated]
  );

  const setHighContrast = useCallback(
    (highContrast: boolean) => {
      const newPrefs = { ...preferences, highContrast };
      setPreferences(newPrefs);
      storePreferences(newPrefs);
      applyAccessibility(preferences.reducedMotion, highContrast);

      if (isAuthenticated) {
        updateAccessibilitySettings({ highContrast });
      }
    },
    [preferences, isAuthenticated]
  );

  const setHideStreak = useCallback(
    (hideStreak: boolean) => {
      const newPrefs = { ...preferences, hideStreak };
      setPreferences(newPrefs);
      storePreferences(newPrefs);

      if (isAuthenticated) {
        updateAccessibilitySettings({ hideStreak });
      }
    },
    [preferences, isAuthenticated]
  );

  const setFocusMode = useCallback(
    (focusMode: FocusMode) => {
      const newPrefs = { ...preferences, focusMode };
      setPreferences(newPrefs);
      storePreferences(newPrefs);

      if (isAuthenticated) {
        updateAccessibilitySettings({ focusMode });
      }
    },
    [preferences, isAuthenticated]
  );

  const setDyslexiaFont = useCallback(
    (enabled: boolean) => {
      const newPrefs = { ...preferences, dyslexiaFont: enabled };
      setPreferences(newPrefs);
      storePreferences(newPrefs);

      if (isAuthenticated) {
        updateAccessibilitySettings({ dyslexiaFont: enabled });
      }
    },
    [preferences, isAuthenticated]
  );

  const setBackgroundSound = useCallback(
    (sound: BackgroundSound) => {
      const newPrefs = { ...preferences, backgroundSound: sound };
      setPreferences(newPrefs);
      storePreferences(newPrefs);

      if (isAuthenticated) {
        updateAccessibilitySettings({ backgroundSound: sound });
      }
    },
    [preferences, isAuthenticated]
  );

  const setSessionTimerMinutes = useCallback(
    (minutes: number) => {
      const newPrefs = { ...preferences, sessionTimerMinutes: minutes };
      setPreferences(newPrefs);
      storePreferences(newPrefs);

      if (isAuthenticated) {
        updateAccessibilitySettings({ sessionTimerMinutes: minutes });
      }
    },
    [preferences, isAuthenticated]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme: preferences.theme,
        setTheme,
        fontSize: preferences.fontSize,
        setFontSize,
        reducedMotion: preferences.reducedMotion,
        setReducedMotion,
        highContrast: preferences.highContrast,
        setHighContrast,
        hideStreak: preferences.hideStreak,
        setHideStreak,
        focusMode: preferences.focusMode,
        setFocusMode,
        dyslexiaFont: preferences.dyslexiaFont,
        setDyslexiaFont,
        backgroundSound: preferences.backgroundSound,
        setBackgroundSound,
        sessionTimerMinutes: preferences.sessionTimerMinutes,
        setSessionTimerMinutes,
        isLoading,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
