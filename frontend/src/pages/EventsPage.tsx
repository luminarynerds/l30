import { Calendar } from 'lucide-react'
import { EventsPageContent } from './events/components'
import StandardPageLayout from '@/components/StandardPageLayout'

export default function EventsPage(): React.ReactElement {
  return (
    <StandardPageLayout
      title="Events & Programs"
      subtitle="Discover workshops, classes, and community gatherings."
      icon={Calendar}
    >
      <EventsPageContent />
    </StandardPageLayout>
  )
}
