import { useCallback, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CreditCard, Loader2 } from 'lucide-react'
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
      return 'bg-amber-400/90 text-amber-900'
    case 'LIMITED':
      return 'bg-purple-500/90 text-white'
    case 'FOUNDERS':
      return 'bg-gradient-to-r from-amber-500 to-yellow-300 text-black'
    default:
      return 'bg-earth-200/80 text-earth-700 dark:bg-earth-700/80 dark:text-earth-200'
  }
}

function TiltCard({ card }: { card: GalleryCard }) {
  const cardRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<number>(0)

  const handleMove = useCallback((e: React.MouseEvent) => {
    const el = cardRef.current
    const glow = glowRef.current
    if (!el || !glow) return

    cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height

      // Subtle tilt -- max 6 degrees, not a carnival ride
      const rotateY = (x - 0.5) * 12
      const rotateX = (0.5 - y) * 8

      el.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`

      // Soft light that follows cursor -- warm, not neon
      glow.style.opacity = '1'
      glow.style.background = `radial-gradient(
        300px circle at ${x * 100}% ${y * 100}%,
        rgba(255, 255, 255, 0.08),
        transparent 70%
      )`
    })
  }, [])

  const handleLeave = useCallback(() => {
    const el = cardRef.current
    const glow = glowRef.current
    if (!el || !glow) return
    cancelAnimationFrame(frameRef.current)
    el.style.transform = ''
    glow.style.opacity = '0'
  }, [])

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative w-full max-w-[320px] rounded-xl overflow-hidden border border-earth-200 dark:border-earth-700 bg-white dark:bg-lsc-dark/60 shadow-md cursor-default"
      style={{
        transition: 'transform 0.15s ease-out, box-shadow 0.25s ease',
        willChange: 'transform',
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget
        el.style.boxShadow = '0 16px 40px -8px rgba(0,0,0,0.25)'
      }}
      onMouseDown={() => {}}
    >
      {/* Glow overlay */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute inset-0 z-10 rounded-xl"
        style={{ opacity: 0, transition: 'opacity 0.3s ease', mixBlendMode: 'soft-light' }}
      />

      <div className="relative aspect-[5/7] overflow-hidden bg-earth-100 dark:bg-earth-900">
        <img
          src={card.cached_cover_url}
          alt={card.cached_title}
          className="w-full h-full object-contain"
          loading="lazy"
        />
        {card.edition.toUpperCase() !== 'STANDARD' && (
          <div className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm ${editionBadge(card.edition)}`}>
            {card.edition}
          </div>
        )}
      </div>
      <div className="p-4 space-y-0.5">
        <h3 className="font-semibold text-sm text-lsc-dark dark:text-lsc-cream leading-tight">
          {card.cached_title}
        </h3>
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
          {card.cached_author_name}
        </p>
        <p className="text-[10px] text-lsc-dark/30 dark:text-lsc-cream/60 font-mono pt-1">
          {card.serial_number}
        </p>
      </div>
    </div>
  )
}

export default function IndieCardGalleryPage() {
  const { data, isLoading } = useQuery<{ cards: GalleryCard[]; total: number }>({
    queryKey: ['indie', 'card-gallery'],
    queryFn: () => fetchApi('/indie/collectible-cards/gallery'),
  })

  const cards = data?.cards ?? []

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Collectible Card Gallery
        </h1>
        <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 max-w-md mx-auto">
          Unique cards issued with Indie Vault ebook purchases.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
        </div>
      )}

      {!isLoading && cards.length === 0 && (
        <div className="text-center py-16">
          <CreditCard className="w-10 h-10 mx-auto text-lsc-dark/15 dark:text-lsc-cream/15 mb-3" />
          <p className="text-sm text-lsc-dark/40 dark:text-lsc-cream/60">No card art to display yet.</p>
        </div>
      )}

      {cards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 justify-items-center">
          {cards.map((card) => (
            <TiltCard key={card.id} card={card} />
          ))}
        </div>
      )}
    </div>
  )
}
