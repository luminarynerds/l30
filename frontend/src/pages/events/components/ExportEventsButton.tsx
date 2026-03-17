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
      className="flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-sm font-medium bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream/80 hover:bg-brand-border dark:hover:bg-brand-surface/90 border-2 border-brand-border dark:border-brand-surface transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent shadow-sm hover:shadow touch-manipulation"
      aria-label={t('events.exportAllEvents')}
    >
      <Download className="w-4 h-4" aria-hidden="true" />
      <span className="hidden sm:inline">{t('events.export')}</span>
    </button>
  )
}
