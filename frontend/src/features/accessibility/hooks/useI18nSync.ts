/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * i18n Synchronization Hook
 * Synchronizes language changes between Accessibility Settings and I18nContext
 *
 * This hook must be called within a component that is inside the I18nProvider.
 * The provider order in App.tsx should be:
 * <I18nProvider>
 *   <UnifiedAccessibilityProvider>
 *     ...
 *   </UnifiedAccessibilityProvider>
 * </I18nProvider>
 */

import { useEffect } from 'react';
import type { Language } from '../../../i18n/translations';
import { useTranslation } from '../../../i18n/I18nContext';

interface UseI18nSyncProps {
  language: Language;
}

/**
 * Hook to synchronize language between accessibility context and i18n context
 * When accessibility language setting changes, update the i18n language
 */
export function useI18nSync({ language }: UseI18nSyncProps) {
  const { setLanguage } = useTranslation();

  useEffect(() => {
    // Sync the language from accessibility settings to i18n
    setLanguage(language);
  }, [language, setLanguage]);
}
