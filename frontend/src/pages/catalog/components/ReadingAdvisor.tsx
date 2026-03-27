import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, ArrowRight, RotateCcw, CircleCheck } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import ShelfBookmark from '@/components/shelf/ShelfBookmark'

const CATALOG_ITEMS = [
  { id: 1, title: 'The Ministry of Time', author: 'Kaliane Bradley', type: 'book', pages: 368, mood: ['Mind-bending', 'Hopeful'] },
  { id: 2, title: 'All Fours', author: 'Miranda July', type: 'book', pages: 320, mood: ['Intense', 'Personal'] },
  { id: 3, title: 'The Serviceberry', author: 'Robin Wall Kimmerer', type: 'book', pages: 160, mood: ['Calm', 'Gentle'] },
  { id: 4, title: 'Unmasking Autism', author: 'Devon Price', type: 'book', pages: 288, mood: ['Personal', 'Hopeful'] },
  { id: 5, title: 'A Different Kind of Normal', author: 'Abigail Balfe', type: 'book', pages: 256, mood: ['Personal', 'Hopeful'] },
  { id: 6, title: 'The Women', author: 'Kristin Hannah', type: 'book', pages: 480, mood: ['Intense', 'Fast-paced'] },
  { id: 7, title: 'The Housemaid', author: 'Freida McFadden', type: 'book', pages: 336, mood: ['Intense', 'Dark'] },
  { id: 8, title: 'Tomorrow, and Tomorrow, and Tomorrow', author: 'Gabrielle Zevin', type: 'audiobook', pages: null, mood: ['Hopeful', 'Mind-bending'] },
  { id: 9, title: 'Demon Copperhead', author: 'Barbara Kingsolver', type: 'audiobook', pages: null, mood: ['Intense', 'Personal'] },
  { id: 10, title: 'The Anxious Generation', author: 'Jonathan Haidt', type: 'book', pages: 400, mood: ['Personal', 'Intense'] },
  { id: 11, title: 'The Wager', author: 'David Grann', type: 'book', pages: 352, mood: ['Fast-paced', 'Intense'] },
  { id: 12, title: 'Gender Queer', author: 'Maia Kobabe', type: 'book', pages: 240, mood: ['Personal', 'Hopeful'] },
  { id: 13, title: 'The Magic Fish', author: 'Trung Le Nguyen', type: 'book', pages: 224, mood: ['Gentle', 'Hopeful'] },
  { id: 14, title: 'Everything Everywhere All at Once', author: 'Daniel Kwan', type: 'dvd', pages: null, mood: ['Mind-bending', 'Funny'] },
  { id: 15, title: 'Autism in Love', author: null, type: 'dvd', pages: null, mood: ['Calm', 'Personal'] },
  { id: 16, title: 'The Strangest Thing', author: 'Tessa McWatt', type: 'book', pages: null, mood: ['Mind-bending'] },
  { id: 17, title: 'A Kind of Spark', author: 'Elle McNicoll', type: 'book', pages: 240, mood: ['Gentle', 'Hopeful'] },
  { id: 18, title: 'The Poet X', author: 'Elizabeth Acevedo', type: 'book', pages: 357, mood: ['Intense', 'Hopeful'] },
  { id: 19, title: 'The Pull of the Stars', author: 'Emma Donoghue', type: 'book', pages: 304, mood: ['Intense', 'Dark'] },
  { id: 20, title: 'The Marrow Thieves', author: 'Cherie Dimaline', type: 'book', pages: null, mood: ['Dark', 'Hopeful'] },
  { id: 21, title: 'How to Keep House While Drowning', author: 'KC Davis', type: 'book', pages: 176, mood: ['Gentle', 'Calm'] },
  { id: 22, title: 'The Carrying', author: 'Ada Limón', type: 'book', pages: 112, mood: ['Calm', 'Personal'] },
  { id: 23, title: 'The Age of AI', author: 'Henry Kissinger', type: 'book', pages: 272, mood: ['Mind-bending'] },
  { id: 24, title: 'Salt, Fat, Acid, Heat', author: 'Samin Nosrat', type: 'book', pages: 480, mood: ['Gentle', 'Funny'] },
  { id: 25, title: 'Wingspan', author: null, type: 'game', pages: null, mood: ['Calm', 'Gentle'] },
]

type Step = 'time' | 'mood' | 'format' | 'results'
type TimeChoice = 'short' | 'medium' | 'long' | 'any'
type MoodChoice = 'calm' | 'intense' | 'hopeful' | 'funny' | 'any'
type FormatChoice = 'book' | 'audio' | 'visual' | 'any'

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

  const getResults = () => {
    return CATALOG_ITEMS.filter(item => {
      // Time filter
      if (time === 'short' && item.pages && item.pages > 200) return false
      if (time === 'medium' && item.pages && (item.pages < 200 || item.pages > 350)) return false
      if (time === 'long' && item.pages && item.pages < 350) return false

      // Mood filter
      if (mood === 'calm' && !item.mood.some(m => ['Calm', 'Gentle'].includes(m))) return false
      if (mood === 'intense' && !item.mood.some(m => ['Intense', 'Fast-paced', 'Dark'].includes(m))) return false
      if (mood === 'hopeful' && !item.mood.includes('Hopeful')) return false
      if (mood === 'funny' && !item.mood.some(m => ['Funny', 'Mind-bending'].includes(m))) return false

      // Format filter
      if (format === 'book' && item.type !== 'book') return false
      if (format === 'audio' && item.type !== 'audiobook') return false
      if (format === 'visual' && !['dvd', 'game'].includes(item.type)) return false

      return true
    }).slice(0, 4)
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-purple-300 dark:border-purple-700 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors w-full sm:w-auto"
      >
        <Sparkles className="w-5 h-5" aria-hidden="true" />
        <span className="text-sm font-semibold">{t('catalog.advisor.notSureWhatToRead')}</span>
      </button>
    )
  }

  return (
    <div className="p-5 rounded-2xl border border-purple-200 dark:border-purple-800/40 bg-purple-50/50 dark:bg-purple-900/10 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" aria-hidden="true" />
          {t('catalog.advisor.letsFindSomething')}
        </h3>
        <button onClick={() => { setIsOpen(false); reset() }} className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream">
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
                className="px-4 py-2 rounded-lg text-sm font-medium border border-purple-200 dark:border-purple-700 text-lsc-dark dark:text-lsc-cream hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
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
                className="px-4 py-2 rounded-lg text-sm font-medium border border-purple-200 dark:border-purple-700 text-lsc-dark dark:text-lsc-cream hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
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
                className="px-4 py-2 rounded-lg text-sm font-medium border border-purple-200 dark:border-purple-700 text-lsc-dark dark:text-lsc-cream hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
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
          {(() => {
            const results = getResults()
            if (results.length === 0) {
              return (
                <div className="text-center py-4">
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
                    {t('catalog.advisor.noExactMatches')}
                  </p>
                  <button onClick={reset} className="text-sm text-purple-600 dark:text-purple-400 font-semibold hover:underline">
                    {t('catalog.advisor.startOver')}
                  </button>
                </div>
              )
            }
            return (
              <div className="space-y-2">
                {results.map(item => (
                  <div key={item.id} className="relative">
                    <Link
                      to={`/catalog/${item.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
                    >
                      <CircleCheck className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" aria-label={t('catalog.shelf.available')} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p>
                        {item.author && <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">{item.author}</p>}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        {item.mood.slice(0, 2).map(m => (
                          <span key={m} className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-500 dark:text-purple-400">
                            {m}
                          </span>
                        ))}
                      </div>
                      <ArrowRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/30 flex-shrink-0" aria-hidden="true" />
                    </Link>
                    <div className="absolute right-12 top-1/2 -translate-y-1/2">
                      <ShelfBookmark catalogItemId={item.id} />
                    </div>
                  </div>
                ))}
                <div className="flex gap-3 mt-3">
                  <button onClick={reset} className="flex items-center gap-1 text-sm text-purple-600 dark:text-purple-400 font-semibold hover:underline">
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('catalog.advisor.tryAgain')}
                  </button>
                </div>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}
