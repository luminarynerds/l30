/**
 * Collectible Card Template
 * Renders a print-ready card at 2.5" x 3.5" (standard trading card size).
 * Display size is larger for screen viewing; uses print-friendly CSS for cardstock printing.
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
      {/* Card preview — larger on screen, standard size for print */}
      <div
        className="relative bg-white rounded-xl shadow-lg overflow-hidden print:shadow-none print:rounded-lg"
        style={{
          width: '320px',
          height: '448px',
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
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
          )}

          {/* Edition badge */}
          {card.edition !== 'standard' && card.edition !== 'STANDARD' && (
            <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
              card.edition === 'signed' || card.edition === 'SIGNED'
                ? 'bg-amber-400 text-amber-900'
                : card.edition === 'FOUNDERS' || card.edition === 'founders'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-300 text-black shadow-lg'
                : 'bg-purple-500 text-white'
            }`}>
              {card.edition}
            </div>
          )}
        </div>

        {/* Info — bottom 40% */}
        <div className="h-[40%] px-4 py-3 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 leading-tight line-clamp-2" title={card.cached_title}>
              {card.cached_title}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              by {card.cached_author_name}
            </p>
          </div>

          <div className="flex items-end justify-between">
            <span className="text-xs text-gray-500 font-mono">
              {card.serial_number}
            </span>
            {card.is_signed && (
              <span className="text-xs text-amber-600 font-medium italic">
                {t('indieCollectibleCard.signed')}
              </span>
            )}
          </div>
        </div>

        {/* Border */}
        <div className="absolute inset-0 rounded-xl border-2 border-lsc-orange/20 pointer-events-none print:rounded-lg" />
      </div>

      {/* Print button (hidden in print) */}
      {showPrintButton && (
        <button
          onClick={handlePrint}
          className="print:hidden px-4 py-2 bg-lsc-orange text-white rounded-lg text-sm font-medium hover:bg-lsc-orange/90"
        >
          {t('indieCollectibleCard.printCard')}
        </button>
      )}
    </div>
  )
}
