/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Regression tests for theme-class resilience.
 *
 * What this guards against: the settings-hash cache in applyThemeClasses
 * making an externally-stripped theme class permanent. If <html> loses its
 * .light/.dark/.high-contrast class while settings are unchanged, the page
 * renders the :root dark tokens under light-mode markup — dark cards with
 * dark text (seen live on the Orange demo, 2026-07-06). Re-applying with
 * unchanged settings must restore the theme class.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../config/defaults.config';
import {
  applyThemeClasses,
  clearThemeCache,
  removeThemeClasses,
} from '../utils/cssApplicator';

describe('theme class re-assertion on cache hit', () => {
  beforeEach(() => {
    clearThemeCache();
    removeThemeClasses();
  });

  afterEach(() => {
    clearThemeCache();
    removeThemeClasses();
    document.documentElement.classList.remove('light');
  });

  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    ['high-contrast', 'high-contrast'],
  ] as const)(
    'restores the %s theme class after external removal with unchanged settings',
    (theme, expectedClass) => {
      const settings = { ...DEFAULT_SETTINGS, theme };
      applyThemeClasses(settings);
      expect(document.documentElement.classList.contains(expectedClass)).toBe(true);

      // Simulate a third-party script (or a buggy applicator elsewhere)
      // stripping every theme class while settings stay unchanged.
      document.documentElement.classList.remove('light', 'dark', 'high-contrast');

      applyThemeClasses(settings); // cache hit — must still re-assert
      expect(document.documentElement.classList.contains(expectedClass)).toBe(true);
    }
  );

  it('exactly one theme class family is present after re-assertion', () => {
    const settings = { ...DEFAULT_SETTINGS, theme: 'dark' as const };
    applyThemeClasses(settings);
    document.documentElement.classList.remove('dark');
    applyThemeClasses(settings);
    const cls = document.documentElement.classList;
    expect(cls.contains('dark')).toBe(true);
    expect(cls.contains('light')).toBe(false);
    expect(cls.contains('high-contrast')).toBe(false);
  });
});
