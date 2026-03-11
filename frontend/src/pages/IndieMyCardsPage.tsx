/**
 * My Collectible Cards Page
 * Shows a user's collection of keepsake cards from indie ebook purchases.
 */
import { useQuery } from '@tanstack/react-query'
import { CreditCard, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { fetchApi } from '@/lib/api-client'
import CollectibleCardTemplate from '@/components/indie/CollectibleCardTemplate'

interface CollectibleCardData {
  id: number
  serial_number: string
  cached_title: string
  cached_author_name: string
  cached_cover_url: string | null
  edition: string
  is_signed: boolean
  qr_url: string | null
  issued_at: string | null
  print_count: number
}

async function getMyCards(page = 1): Promise<{ cards: CollectibleCardData[]; total: number }> {
  return fetchApi(`/indie/collectible-cards/my-cards?page=${page}`)
}

async function recordPrint(cardId: number): Promise<void> {
  await fetchApi(`/indie/collectible-cards/${cardId}/printed`, { method: 'POST' })
}

export default function IndieMyCardsPage() {
  const { t } = useTranslation()

  const cardsQuery = useQuery({
    queryKey: ['indie', 'my-cards'],
    queryFn: () => getMyCards(),
  })

  if (cardsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
      </div>
    )
  }

  const cards = cardsQuery.data?.cards ?? []

  if (cards.length === 0) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <CreditCard className="w-16 h-16 mx-auto mb-4 text-lsc-orange/40" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieMyCards.noCards')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          {t('indieMyCards.noCardsDesc')}
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieMyCards.title')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          {t('indieMyCards.subtitle', { count: String(cards.length) })}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 justify-items-center">
        {cards.map((card) => (
          <CollectibleCardTemplate
            key={card.id}
            card={card}
            onPrint={() => recordPrint(card.id)}
          />
        ))}
      </div>
    </div>
  )
}
