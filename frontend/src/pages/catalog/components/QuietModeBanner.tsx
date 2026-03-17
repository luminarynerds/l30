import { VolumeX, X } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'

interface QuietModeBannerProps {
  onEnable: () => void
  onDismiss: () => void
}

export default function QuietModeBanner({ onEnable, onDismiss }: QuietModeBannerProps) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-xl bg-brand-cream dark:bg-earth-800 border border-brand-border dark:border-earth-700" role="status">
      <VolumeX className="w-5 h-5 text-brand-accent flex-shrink-0" aria-hidden="true" />
      <p className="text-sm text-brand-dark dark:text-brand-cream flex-1">
        Feeling overwhelmed? Try <strong className="font-semibold">Quiet Mode</strong> for a calmer experience.
      </p>
      <button
        onClick={onEnable}
        className="px-3 py-1.5 text-sm font-semibold bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 flex-shrink-0"
      >
        {t('catalog.banner.enable')}
      </button>
      <button
        onClick={onDismiss}
        className="p-1.5 text-brand-dark/50 dark:text-brand-cream/50 hover:text-brand-dark dark:hover:text-brand-cream flex-shrink-0"
        aria-label={t('catalog.banner.dismiss')}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
