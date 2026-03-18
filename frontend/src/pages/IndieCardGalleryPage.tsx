import { useQuery } from '@tanstack/react-query'
import { CreditCard, Loader2, Sparkles } from 'lucide-react'
import { fetchApi } from '@/lib/api-client'

interface GalleryCard {
  id: number
  serial_number: string
  cached_title: string
  cached_author_name: string
  cached_cover_url: string
  edition: string
  is_signed: boolean
  issued_at: string | null
}

function editionBadge(edition: string): string {
  switch (edition.toUpperCase()) {
    case 'SIGNED':
      return 'bg-amber-400 text-amber-900'
    case 'LIMITED':
      return 'bg-purple-500 text-white'
    case 'FOUNDERS':
      return 'bg-gradient-to-r from-amber-500 to-yellow-300 text-black shadow-lg'
    default:
      return 'bg-earth-200 text-earth-700 dark:bg-earth-700 dark:text-earth-200'
  }
}

export default function IndieCardGalleryPage() {
  const { data, isLoading } = useQuery<{ cards: GalleryCard[]; total: number }>({
    queryKey: ['indie', 'card-gallery'],
    queryFn: () => fetchApi('/indie/collectible-cards/gallery'),
  })

  const cards = data?.cards ?? []

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="text-center space-y-3">
        <div className="flex items-center justify-center gap-3">
          <Sparkles className="w-7 h-7 text-lsc-orange" />
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Collectible Card Gallery
          </h1>
          <Sparkles className="w-7 h-7 text-lsc-orange" />
        </div>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/60 max-w-xl mx-auto">
          Unique card art from the LSCRL Indie platform. Each card is issued when a patron purchases an ebook from the Indie Vault.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
        </div>
      )}

      {!isLoading && cards.length === 0 && (
        <div className="text-center py-16">
          <CreditCard className="w-12 h-12 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20 mb-3" />
          <p className="text-lsc-dark/50 dark:text-lsc-cream/50">No card art to display yet.</p>
        </div>
      )}

      {cards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 justify-items-center">
          {cards.map((card) => (
            <div
              key={card.id}
              className="group w-full max-w-[320px] rounded-xl overflow-hidden border border-earth-200 dark:border-earth-700 bg-white dark:bg-lsc-dark/60 shadow-sm hover:shadow-xl transition-all hover:-translate-y-1"
            >
              <div className="relative aspect-[5/7] overflow-hidden bg-gradient-to-b from-earth-200 to-earth-100 dark:from-earth-800 dark:to-earth-900">
                <img
                  src={card.cached_cover_url}
                  alt={card.cached_title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                {card.edition.toUpperCase() !== 'STANDARD' && (
                  <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${editionBadge(card.edition)}`}>
                    {card.edition}
                  </div>
                )}
              </div>
              <div className="p-4 space-y-1">
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream leading-tight">
                  {card.cached_title}
                </h3>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                  {card.cached_author_name}
                </p>
                <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40 font-mono">
                  {card.serial_number}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
