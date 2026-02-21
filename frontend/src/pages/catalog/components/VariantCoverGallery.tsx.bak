import { useState } from 'react'
import { Image, X } from 'lucide-react'
import { clsx } from '@/utils/helpers'

export interface VariantCover {
  id: string
  type: string
  artist?: string
  printRun?: string
  retailerExclusive?: string
  imageUrl?: string
}

interface VariantCoverGalleryProps {
  variants: VariantCover[]
  seriesTitle: string
}

const VARIANT_TYPE_LABELS: Record<string, string> = {
  standard: 'Standard Cover',
  variant: 'Variant Cover',
  original_art: 'Original Art',
  virgin_art: 'Virgin Art',
  photo: 'Photo Cover',
  blank: 'Blank Cover',
  retailer_exclusive: 'Retailer Exclusive',
  convention: 'Convention Exclusive',
  limited: 'Limited Edition',
  deluxe: 'Deluxe Edition',
  incentive: 'Incentive Variant',
  special_edition: 'Special Edition',
  dynamic: 'Dynamic Cover',
  holographic: 'Holographic',
}

export default function VariantCoverGallery({ variants, seriesTitle }: VariantCoverGalleryProps): React.ReactElement | null {
  const [selectedVariant, setSelectedVariant] = useState<VariantCover | null>(null)

  if (!variants || variants.length === 0) {
    return null
  }

  const defaultCover: VariantCover = {
    id: 'default',
    type: 'standard',
  }

  const allCovers = [defaultCover, ...variants]

  return (
    <>
      <div className="space-y-4">
        <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Image aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          Variant Covers ({variants.length})
        </h3>

        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
          {allCovers.map((cover, index) => (
            <button
              key={cover.id || `variant-${index}`}
              onClick={() => setSelectedVariant(cover)}
              className="group relative aspect-[3/4] rounded-lg overflow-hidden border-2 border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              aria-label={`${VARIANT_TYPE_LABELS[cover.type] || cover.type}${cover.artist ? ` by ${cover.artist}` : ''}`}
            >
              {/* Cover Image or Placeholder */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#4A6fa5] to-[#6B5B95] flex items-center justify-center">
                {cover.imageUrl ? (
                  <img
                    src={cover.imageUrl}
                    alt={VARIANT_TYPE_LABELS[cover.type] || cover.type}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center text-white/70 p-2">
                    <Image className="w-8 h-8 mb-1" aria-hidden="true" />
                    <span className="text-xs font-medium">{VARIANT_TYPE_LABELS[cover.type] || cover.type}</span>
                  </div>
                )}
              </div>

              {/* Overlay on hover */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                <span className="text-xs font-medium text-white">
                  {VARIANT_TYPE_LABELS[cover.type] || cover.type}
                </span>
              </div>

              {/* Badge */}
              {cover.retailerExclusive && (
                <div className="absolute top-1 right-1 px-2 py-1 bg-lsc-orange text-white text-xs font-semibold rounded">
                  Exclusive
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Expanded view modal */}
      {selectedVariant && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setSelectedVariant(null)}
        >
          <div
            className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); } }}
            role="button"
          >
            {/* Header */}
            <div className="sticky top-0 flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-lsc-dark/50">
              <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                {VARIANT_TYPE_LABELS[selectedVariant.type] || selectedVariant.type}
              </h2>
              <button
                onClick={() => setSelectedVariant(null)}
                className="p-2 hover:bg-lsc-orange/10 rounded-lg transition-colors"
                aria-label="Close variant cover details"
              >
                <X className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" aria-hidden="true" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Cover Image */}
              <div className="aspect-[3/4] bg-gradient-to-br from-[#4A6fa5] to-[#6B5B95] rounded-lg overflow-hidden flex items-center justify-center">
                {selectedVariant.imageUrl ? (
                  <img
                    src={selectedVariant.imageUrl}
                    alt={VARIANT_TYPE_LABELS[selectedVariant.type] || selectedVariant.type}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center text-white/70">
                    <Image className="w-16 h-16 mb-2" aria-hidden="true" />
                    <span className="text-lg font-medium">{VARIANT_TYPE_LABELS[selectedVariant.type] || selectedVariant.type}</span>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="grid gap-4">
                {selectedVariant.artist && (
                  <div>
                    <h3 className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wide mb-1">
                      Artist
                    </h3>
                    <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                      {selectedVariant.artist}
                    </p>
                  </div>
                )}

                {selectedVariant.printRun && (
                  <div>
                    <h3 className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wide mb-1">
                      Print Run
                    </h3>
                    <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                      {selectedVariant.printRun}
                    </p>
                  </div>
                )}

                {selectedVariant.retailerExclusive && (
                  <div>
                    <h3 className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wide mb-1">
                      Retailer Exclusive
                    </h3>
                    <p className="inline-flex items-center gap-2 px-3 py-1.5 bg-lsc-orange/10 text-lsc-orange rounded-full text-sm font-medium">
                      {selectedVariant.retailerExclusive}
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-lsc-border dark:border-earth-700">
                  <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    From: <span className="font-medium text-lsc-dark dark:text-lsc-cream">{seriesTitle}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
