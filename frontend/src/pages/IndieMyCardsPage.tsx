/**
 * My Collectible Cards Page
 * Shows a user's collection of keepsake cards from indie ebook purchases,
 * plus their vault digital access cards for ebook reading.
 */
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CreditCard, ExternalLink, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { fetchApi } from '@/lib/api-client'
import { API_BASE } from '@/api/types'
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

interface VaultCard {
  id: number
  card_number: string
  order_id: number
  user_id: number
  ebook_id: number
  status: string
  issued_at: string
  expires_at: string | null
  last_accessed_at: string | null
  access_count: number
  created_at: string
}

async function getMyCards(page = 1): Promise<{ cards: CollectibleCardData[]; total: number }> {
  return fetchApi(`/indie/collectible-cards/my-cards?page=${page}`)
}

async function recordPrint(cardId: number): Promise<void> {
  await fetchApi(`/indie/collectible-cards/${cardId}/printed`, { method: 'POST' })
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function statusColor(status: string): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    case 'expired':
      return 'bg-earth-200 text-earth-700 dark:bg-earth-800/30 dark:text-earth-400'
    case 'revoked':
    case 'suspended':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    default:
      return 'bg-earth-100 text-earth-600 dark:bg-earth-800/30 dark:text-earth-400'
  }
}

/** Fetches the ebook title for a single vault card via the catalog endpoint. */
function VaultCardEbookTitle({ ebookId }: { ebookId: number }) {
  const { data, isLoading } = useQuery<{ title: string }>({
    queryKey: ['indie', 'catalog', ebookId],
    queryFn: () => fetchApi(`/indie/catalog/${ebookId}`),
    staleTime: 5 * 60 * 1000,
  })

  if (isLoading) {
    return <span className="inline-block w-24 h-4 bg-earth-200 dark:bg-earth-700 rounded animate-pulse" />
  }

  return <>{data?.title ?? `Ebook #${ebookId}`}</>
}

export default function IndieMyCardsPage() {
  const { t } = useTranslation()

  const cardsQuery = useQuery({
    queryKey: ['indie', 'my-cards'],
    queryFn: () => getMyCards(),
  })

  const vaultQuery = useQuery<{ items: VaultCard[]; total: number }>({
    queryKey: ['indie', 'vault-cards'],
    queryFn: () => fetchApi('/indie/vault/cards'),
  })

  const isLoading = cardsQuery.isLoading && vaultQuery.isLoading

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
      </div>
    )
  }

  const cards = cardsQuery.data?.cards ?? []
  const vaultCards = vaultQuery.data?.items ?? []
  const hasNothing = cards.length === 0 && vaultCards.length === 0

  if (hasNothing) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <CreditCard className="w-16 h-16 mx-auto mb-4 text-brand-accent/40" />
        <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          {t('indieMyCards.noCards')}
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          {t('indieMyCards.noCardsDesc')}
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      {/* ------------------------------------------------------------------ */}
      {/* Vault Digital Access Cards                                          */}
      {/* ------------------------------------------------------------------ */}
      {vaultQuery.isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
        </div>
      ) : vaultCards.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-6 h-6 text-brand-accent" />
            <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
              Your Ebook Access
            </h2>
          </div>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mb-5">
            Digital access cards from the Indie Vault. Each card grants permanent reading access to a purchased ebook.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {vaultCards.map((vc) => (
              <div
                key={vc.id}
                className="rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-brand-dark/60 p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                {/* Top row: title + status badge */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <h3 className="text-base font-semibold text-brand-dark dark:text-brand-cream leading-tight">
                    <VaultCardEbookTitle ebookId={vc.ebook_id} />
                  </h3>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium uppercase tracking-wide ${statusColor(vc.status)}`}>
                    {vc.status}
                  </span>
                </div>

                {/* Card details */}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mb-4">
                  <dt className="text-brand-dark/50 dark:text-brand-cream/50">Card</dt>
                  <dd className="font-mono text-xs text-brand-dark dark:text-brand-cream">{vc.card_number}</dd>

                  <dt className="text-brand-dark/50 dark:text-brand-cream/50">Issued</dt>
                  <dd className="text-brand-dark dark:text-brand-cream">{formatDate(vc.issued_at)}</dd>

                  <dt className="text-brand-dark/50 dark:text-brand-cream/50">Reads</dt>
                  <dd className="text-brand-dark dark:text-brand-cream">{vc.access_count}</dd>

                  {vc.expires_at && (
                    <>
                      <dt className="text-brand-dark/50 dark:text-brand-cream/50">Expires</dt>
                      <dd className="text-brand-dark dark:text-brand-cream">{formatDate(vc.expires_at)}</dd>
                    </>
                  )}
                </dl>

                {/* Read button */}
                {vc.status === 'active' && (
                  <a
                    href={`${API_BASE}/indie/vault/cards/${vc.id}/download`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-accent text-white text-sm font-medium hover:bg-brand-accent/90 transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    Read
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Collectible Cards                                                   */}
      {/* ------------------------------------------------------------------ */}
      {cards.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="w-6 h-6 text-brand-accent" />
            <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
              {t('indieMyCards.title')}
            </h2>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-5">
            {t('indieMyCards.subtitle', { count: String(cards.length) })}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 justify-items-center">
            {cards.map((card) => (
              <CollectibleCardTemplate
                key={card.id}
                card={card}
                onPrint={() => recordPrint(card.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
