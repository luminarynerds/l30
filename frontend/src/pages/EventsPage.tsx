import { Calendar } from 'lucide-react'
import { EventsPageContent } from './events/components'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function EventsPage(): React.ReactElement {
  usePageTitle('Events & Programs')
  const { t } = useTranslation()
  return (
    <StandardPageLayout
      title="Events & Programs"
      subtitle={t('events.discoverWorkshopsClassesAndCommunity')}
      icon={Calendar}
    >
      <EventsPageContent />
    </StandardPageLayout>
  )
}
