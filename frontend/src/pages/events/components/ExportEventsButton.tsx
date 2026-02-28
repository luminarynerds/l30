import { Download } from 'lucide-react'
import { downloadICalFeed } from '@/utils/calendarExport'
import { useTranslation } from '@/i18n/I18nContext'
import type { Event } from '@/api/api'

export default function ExportEventsButton({ events }: { events: Event[] }): React.ReactElement {
  const { t } = useTranslation()
  const handleExport = () => {
    downloadICalFeed(events, 'library-events.ics')
  }

  return (
    <button
      onClick={handleExport}
      className="flex items-center gap-2 px-3 py-2 min-h-[44px] text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
      aria-label={t('events.exportAllEvents')}
    >
      <Download className="w-4 h-4" aria-hidden="true" />
      <span className="hidden sm:inline">{t('events.export')}</span>
    </button>
  )
}
