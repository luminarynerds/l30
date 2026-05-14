/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * Theme Loader
 *
 * Dynamically loads theme CSS files to reduce initial bundle size.
 * Uses a singleton pattern to prevent duplicate loading.
 */

// Track loaded themes to prevent duplicate loading
const loadedThemes = new Set<string>();
const loadingThemes = new Map<string, Promise<void>>();

// Theme file mappings
const THEME_FILES: Record<string, string> = {
  'neuro-inclusive': new URL('../styles/neuro-inclusive.css', import.meta.url).href,
  'colorblind': new URL('../styles/colorblind.css', import.meta.url).href,
};

/**
 * Load a theme CSS file dynamically
 *
 * @param theme - Theme name to load
 * @returns Promise that resolves when theme is loaded
 */
export async function loadTheme(theme: string): Promise<void> {
  // Already loaded
  if (loadedThemes.has(theme)) {
    return Promise.resolve();
  }

  // Currently loading - return existing promise
  if (loadingThemes.has(theme)) {
    return loadingThemes.get(theme)!;
  }

  const themePath = THEME_FILES[theme];
  if (!themePath) {
    Sentry.captureMessage(`Unknown theme: ${theme}`, 'warning');
    return Promise.resolve();
  }

  // Create loading promise
  const loadPromise = new Promise<void>((resolve, _reject) => {
    // Check if already loaded via link tag
    const existingLink = document.querySelector(`link[data-theme="${theme}"]`);
    if (existingLink) {
      loadedThemes.add(theme);
      resolve();
      return;
    }

    // Create and append link element
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = themePath;
    link.dataset.theme = theme;

    link.onload = () => {
      loadedThemes.add(theme);
      loadingThemes.delete(theme);
      resolve();
    };

    link.onerror = () => {
      loadingThemes.delete(theme);
      // Don't reject - theme CSS is optional
      Sentry.captureMessage(`Failed to load theme: ${theme}`, 'warning');
      resolve();
    };

    document.head.appendChild(link);
  });

  loadingThemes.set(theme, loadPromise);
  return loadPromise;
}

/**
 * Apply a theme by loading its CSS and adding its class
 *
 * @param theme - Theme name to apply
 * @returns Promise that resolves when theme is applied
 */
export async function applyTheme(theme: string): Promise<void> {
  await loadTheme(theme);

  // Remove existing theme classes
  const themeClasses = Object.keys(THEME_FILES).map((t) => `theme-${t}`);
  document.documentElement.classList.remove(...themeClasses);

  // Add new theme class
  if (theme !== 'default') {
    document.documentElement.classList.add(`theme-${theme}`);
  }
}

/**
 * Preload themes that might be needed
 * Useful for improving UX by loading themes before user requests them
 *
 * @param themes - Array of theme names to preload
 */
export function preloadThemes(themes: string[]): void {
  themes.forEach((theme) => {
    // Use requestIdleCallback for non-critical loading
    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (callback: () => void) => void }).requestIdleCallback(() => loadTheme(theme));
    } else {
      setTimeout(() => loadTheme(theme), 100);
    }
  });
}

/**
 * Unload a theme CSS file
 *
 * @param theme - Theme name to unload
 */
export function unloadTheme(theme: string): void {
  const link = document.querySelector(`link[data-theme="${theme}"]`);
  if (link) {
    link.remove();
    loadedThemes.delete(theme);
  }
}

/**
 * Check if a theme is currently loaded
 *
 * @param theme - Theme name to check
 * @returns Whether the theme is loaded
 */
export function isThemeLoaded(theme: string): boolean {
  return loadedThemes.has(theme);
}

/**
 * Get list of all loaded themes
 *
 * @returns Array of loaded theme names
 */
export function getLoadedThemes(): string[] {
  return Array.from(loadedThemes);
}
