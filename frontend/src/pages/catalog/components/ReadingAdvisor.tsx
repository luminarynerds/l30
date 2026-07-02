/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Sparkles, ArrowRight, RotateCcw, CircleCheck, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import ShelfBookmark from '@/components/shelf/ShelfBookmark'
import { searchCatalog, type CatalogItem } from '@/api/api'
import { catalogItemLink } from '../utils/catalogHelpers'

type Step = 'time' | 'mood' | 'format' | 'results'
type TimeChoice = 'short' | 'medium' | 'long' | 'any'
type MoodChoice = 'calm' | 'intense' | 'hopeful' | 'funny' | 'any'
type FormatChoice = 'book' | 'audio' | 'visual' | 'any'

const MOOD_KEYWORDS: Record<Exclude<MoodChoice, 'any'>, string> = {
  calm: 'gentle wellness mindfulness',
  intense: 'thriller suspense mystery',
  hopeful: 'inspirational hope uplifting',
  funny: 'humor comedy',
}

const FORMAT_TYPES: Record<Exclude<FormatChoice, 'any'>, string[]> = {
  book: ['book'],
  audio: ['audiobook', 'cd'],
  visual: ['dvd', 'bluray', 'game'],
}

function filterByTime(items: CatalogItem[], time: TimeChoice): CatalogItem[] {
  if (time === 'any') return items
  return items.filter((item) => {
    const pages = item.page_count
    if (!pages) return false
    if (time === 'short') return pages < 200
    if (time === 'medium') return pages >= 200 && pages <= 350
    return pages > 350
  })
}

export default function ReadingAdvisor() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<Step>('time')
  const [time, setTime] = useState<TimeChoice | null>(null)
  const [mood, setMood] = useState<MoodChoice | null>(null)
  const [format, setFormat] = useState<FormatChoice | null>(null)

  const reset = () => {
    setStep('time')
    setTime(null)
    setMood(null)
    setFormat(null)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['reading-advisor', time, mood, format],
    queryFn: async () => {
      const query = mood && mood !== 'any' ? MOOD_KEYWORDS[mood] : undefined
      const itemTypes = format && format !== 'any' ? FORMAT_TYPES[format] : undefined
      const params: Parameters<typeof searchCatalog>[0] = {
        query: query || '',
        status: 'available',
        per_page: 20,
      }
      if (itemTypes?.[0]) params.item_type = itemTypes[0]
      const res = await searchCatalog(params)
      let items = res.items
      if (itemTypes && itemTypes.length > 1) {
        items = items.filter((i) => itemTypes.includes(i.item_type))
      }
      if (time) {
        items = filterByTime(items, time)
      }
      return items.slice(0, 4)
    },
    enabled: step === 'results' && !!time && !!mood && !!format,
    staleTime: 60_000,
  })

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-category-300 dark:border-category-700 text-category-600 dark:text-category-400 hover:bg-category-50 dark:hover:bg-category-900/20 transition-colors w-full sm:w-auto"
      >
        <Sparkles className="w-5 h-5" aria-hidden="true" />
        <span className="text-sm font-semibold">{t('catalog.advisor.notSureWhatToRead')}</span>
      </button>
    )
  }

  return (
    <div className="p-5 rounded-xl border border-category-200 dark:border-category-800/40 bg-category-50/50 dark:bg-category-900/10 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-base font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-category-500" aria-hidden="true" />
          {t('catalog.advisor.letsFindSomething')}
        </h3>
        <button onClick={() => { setIsOpen(false); reset() }} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream">
          {t('catalog.advisor.close')}
        </button>
      </div>

      {/* Step 1: Time */}
      {step === 'time' && (
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('catalog.advisor.howMuchTime')}</p>
          <div className="flex flex-wrap gap-2">
            {([
              { value: 'short', labelKey: 'catalog.advisor.timeShort' },
              { value: 'medium', labelKey: 'catalog.advisor.timeMedium' },
              { value: 'long', labelKey: 'catalog.advisor.timeLong' },
              { value: 'any', labelKey: 'catalog.advisor.timeAny' },
            ] as const).map(opt => (
              <button
                key={opt.value}
                onClick={() => { setTime(opt.value); setStep('mood') }}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-category-200 dark:border-category-700 text-lsc-dark dark:text-lsc-cream hover:bg-category-100 dark:hover:bg-category-900/30 transition-colors"
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Mood */}
      {step === 'mood' && (
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('catalog.advisor.whatMood')}</p>
          <div className="flex flex-wrap gap-2">
            {([
              { value: 'calm', labelKey: 'catalog.advisor.moodCalm' },
              { value: 'intense', labelKey: 'catalog.advisor.moodIntense' },
              { value: 'hopeful', labelKey: 'catalog.advisor.moodHopeful' },
              { value: 'funny', labelKey: 'catalog.advisor.moodFunny' },
              { value: 'any', labelKey: 'catalog.advisor.moodAny' },
            ] as const).map(opt => (
              <button
                key={opt.value}
                onClick={() => { setMood(opt.value); setStep('format') }}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-category-200 dark:border-category-700 text-lsc-dark dark:text-lsc-cream hover:bg-category-100 dark:hover:bg-category-900/30 transition-colors"
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Format */}
      {step === 'format' && (
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('catalog.advisor.howEnjoy')}</p>
          <div className="flex flex-wrap gap-2">
            {([
              { value: 'book', labelKey: 'catalog.advisor.formatBook' },
              { value: 'audio', labelKey: 'catalog.advisor.formatAudio' },
              { value: 'visual', labelKey: 'catalog.advisor.formatVisual' },
              { value: 'any', labelKey: 'catalog.advisor.formatAny' },
            ] as const).map(opt => (
              <button
                key={opt.value}
                onClick={() => { setFormat(opt.value); setStep('results') }}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-category-200 dark:border-category-700 text-lsc-dark dark:text-lsc-cream hover:bg-category-100 dark:hover:bg-category-900/30 transition-colors"
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {step === 'results' && (
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('catalog.advisor.picksForYou')}</p>

          {/* Polite live region: persists across the loading/result swap so
              screen readers get one announcement instead of a torn-down node */}
          <div role="status" aria-live="polite" className="sr-only">
            {isLoading
              ? t('common.loading', 'Loading…')
              : t('catalog.advisor.resultCount', '{{count}} items shown').replace('{{count}}', String(data?.length ?? 0))}
          </div>

          {isLoading && (
            <div className="flex items-center gap-3 py-6 justify-center">
              <Loader2 className="w-5 h-5 text-category-500 motion-safe:animate-spin" aria-hidden="true" />
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">{t('catalog.advisor.finding')}</span>
            </div>
          )}

          {!isLoading && data && data.length === 0 && (
            <div className="text-center py-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mb-3">
                {t('catalog.advisor.noExactMatches')}
              </p>
              <button onClick={reset} className="text-sm text-category-600 dark:text-category-400 font-semibold hover:underline">
                {t('catalog.advisor.startOver')}
              </button>
            </div>
          )}

          {!isLoading && data && data.length > 0 && (
            <div className="space-y-2">
              {data.map(item => (
                <div key={item.id} className="relative">
                  <Link
                    to={catalogItemLink(item.id, item.title)}
                    className="flex items-center gap-3 p-3 rounded-xl bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 hover:border-category-300 dark:hover:border-category-700 transition-colors"
                  >
                    <CircleCheck className="w-4 h-4 text-status-success-600 dark:text-status-success-400 flex-shrink-0" aria-label={t('catalog.shelf.available')} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p>
                      {item.author && <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{item.author}</p>}
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {item.subjects?.split(',').slice(0, 2).map(s => s.trim()).filter(Boolean).map(s => (
                        <span key={s} className="text-[10px] px-1.5 py-0.5 rounded-full bg-category-50 dark:bg-category-900/20 text-category-500 dark:text-category-400">
                          {s}
                        </span>
                      ))}
                    </div>
                    <ArrowRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 flex-shrink-0" aria-hidden="true" />
                  </Link>
                  <div className="absolute right-12 top-1/2 -translate-y-1/2">
                    <ShelfBookmark catalogItemId={item.id} />
                  </div>
                </div>
              ))}
              <div className="flex gap-3 mt-3">
                <button onClick={reset} className="flex items-center gap-1 text-sm text-category-600 dark:text-category-400 font-semibold hover:underline">
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('catalog.advisor.tryAgain')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
