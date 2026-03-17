/**
 * Collectible Card Template
 * Renders a print-ready card at 2.5" x 3.5" (standard trading card size).
 * Uses print-friendly CSS for cardstock printing.
 */

interface CollectibleCardData {
  serial_number: string
  cached_title: string
  cached_author_name: string
  cached_cover_url: string | null
  edition: string
  is_signed: boolean
  qr_url: string | null
}

interface CollectibleCardTemplateProps {
  card: CollectibleCardData
  showPrintButton?: boolean
  onPrint?: () => void
}

import { useTranslation } from '@/i18n'

export default function CollectibleCardTemplate({
  card,
  showPrintButton = true,
  onPrint,
}: CollectibleCardTemplateProps) {
  const { t } = useTranslation()
  const handlePrint = () => {
    onPrint?.()
    window.print()
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Card preview */}
      <div
        className="relative bg-white rounded-lg shadow-lg overflow-hidden print:shadow-none"
        style={{
          width: '2.5in',
          height: '3.5in',
        }}
      >
        {/* Cover art — top 60% */}
        <div className="relative h-[60%] bg-gradient-to-b from-earth-200 to-earth-100 overflow-hidden">
          {card.cached_cover_url ? (
            <img
              src={card.cached_cover_url}
              alt={card.cached_title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-earth-400">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
          )}

          {/* Edition badge */}
          {card.edition !== 'standard' && (
            <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider ${
              card.edition === 'signed'
                ? 'bg-amber-400 text-amber-900'
                : 'bg-purple-500 text-white'
            }`}>
              {card.edition}
            </div>
          )}
        </div>

        {/* Info — bottom 40% */}
        <div className="h-[40%] px-3 py-2 flex flex-col justify-between">
          <div>
            <h3 className="text-[11px] font-bold text-gray-900 leading-tight line-clamp-2">
              {card.cached_title}
            </h3>
            <p className="text-[9px] text-gray-600 mt-0.5">
              by {card.cached_author_name}
            </p>
          </div>

          <div className="flex items-end justify-between">
            <span className="text-[7px] text-gray-400 font-mono">
              {card.serial_number}
            </span>
            {card.is_signed && (
              <span className="text-[8px] text-amber-600 font-medium italic">
                {t('indieCollectibleCard.signed')}
              </span>
            )}
          </div>
        </div>

        {/* Border */}
        <div className="absolute inset-0 rounded-lg border-2 border-brand-accent/20 pointer-events-none" />
      </div>

      {/* Print button (hidden in print) */}
      {showPrintButton && (
        <button
          onClick={handlePrint}
          className="print:hidden px-4 py-2 bg-brand-accent text-white rounded-lg text-sm font-medium hover:bg-brand-accent/90"
        >
          {t('indieCollectibleCard.printCard')}
        </button>
      )}
    </div>
  )
}
