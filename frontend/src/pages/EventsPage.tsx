/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Calendar } from 'lucide-react'
import { EventsPageContent } from './events/components'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function EventsPage(): React.ReactElement {
  const { t } = useTranslation()
  usePageTitle(t('navigation.eventsAndPrograms'))
  return (
    <StandardPageLayout
      title={t('navigation.eventsAndPrograms')}
      subtitle={t('events.discoverWorkshopsClassesAndCommunity')}
      icon={Calendar}
    >
      <EventsPageContent />
    </StandardPageLayout>
  )
}
