/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useTranslation } from '@/i18n/I18nContext'
import { LexilePresetStrip, TEEN_BANDS } from '../components/LexilePresetStrip'

export default function TeenPage(): JSX.Element {
  const { t } = useTranslation()
  return (
    <main className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">{t('teen_page_title')}</h1>
      <p className="mb-6">{t('teen_page_intro')}</p>
      <LexilePresetStrip bands={TEEN_BANDS} basePath="/catalog" />
    </main>
  )
}
