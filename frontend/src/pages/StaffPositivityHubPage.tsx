import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Heart, Sparkles, Send, Trophy, MessageSquareHeart, BookHeart, SmilePlus } from 'lucide-react'
import { StaffSidebar } from './StaffDashboardPage'

type PositivityEntryType = 'feedback' | 'win' | 'program' | 'thank-you' | 'compliment' | 'story' | 'appreciation'

interface PositivityEntry {
  id: string
  type: PositivityEntryType
  text: string
  createdAt: string
}

const STORAGE_KEY = 'lsc-staff-positivity-entries'

const entryTypeLabels: Record<PositivityEntryType, string> = {
  feedback: 'Positive patron feedback',
  win: 'Win of the day',
  program: 'Program celebration',
  'thank-you': 'Thank-you note',
  compliment: 'Compliment to forward',
  story: 'Heartwarming patron story',
  appreciation: 'Staff appreciation',
}

export function summarizePositivity(entries: PositivityEntry[], complaintsCount: number): { praiseCount: number; ratioLabel: string } {
  const praiseCount = entries.length

  if (praiseCount === 0 && complaintsCount === 0) {
    return { praiseCount, ratioLabel: 'No entries yet' }
  }

  if (complaintsCount === 0) {
    return { praiseCount, ratioLabel: 'All praise this month' }
  }

  const ratio = (praiseCount / complaintsCount).toFixed(1)
  return { praiseCount, ratioLabel: `${ratio}:1 praise-to-complaint` }
}

export default function StaffPositivityHubPage(): React.ReactElement {
  const [entryType, setEntryType] = useState<PositivityEntryType>('feedback')
  const [entryText, setEntryText] = useState('')
  const [complaintsCount, setComplaintsCount] = useState(0)
  const [entries, setEntries] = useState<PositivityEntry[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as PositivityEntry[]
      if (Array.isArray(parsed)) {
        setEntries(parsed)
      }
    } catch {
      setEntries([])
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }, [entries])

  const monthlyDigest = useMemo(() => {
    const groups = entries.reduce<Record<PositivityEntryType, number>>((acc, entry) => {
      acc[entry.type] = (acc[entry.type] || 0) + 1
      return acc
    }, {
      feedback: 0,
      win: 0,
      program: 0,
      'thank-you': 0,
      compliment: 0,
      story: 0,
      appreciation: 0,
    })

    return groups
  }, [entries])

  const positivitySummary = summarizePositivity(entries, complaintsCount)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()

    const trimmed = entryText.trim()
    if (!trimmed) {
      return
    }

    const newEntry: PositivityEntry = {
      id: crypto.randomUUID(),
      type: entryType,
      text: trimmed,
      createdAt: new Date().toISOString(),
    }

    setEntries((prev) => [newEntry, ...prev])
    setEntryText('')
  }

  return (
    <div className="min-h-screen bg-lsc-cream/30 dark:bg-earth-900">
      <div className="max-w-7xl mx-auto px-4 py-6 lg:py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Positivity Hub</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">Counter negativity bias with documented joy. Track wins, gratitude, and stories that remind us why we do this work.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[256px_1fr] gap-6">
          <StaffSidebar activeTab="positivity" />

          <main className="space-y-6">
            <section className="bg-white dark:bg-earth-800 rounded-xl shadow-soft-sm p-6">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <SmilePlus className="w-5 h-5 text-lsc-orange" />
                Log positive patron feedback quickly
              </h2>
              <form onSubmit={handleSubmit} className="mt-4 grid gap-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    Entry type
                    <select
                      value={entryType}
                      onChange={(event) => setEntryType(event.target.value as PositivityEntryType)}
                      className="mt-1 w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 px-3 py-2"
                    >
                      {Object.entries(entryTypeLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    Complaints logged this month
                    <input
                      type="number"
                      min={0}
                      value={complaintsCount}
                      onChange={(event) => setComplaintsCount(Number(event.target.value || 0))}
                      className="mt-1 w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 px-3 py-2"
                    />
                  </label>
                </div>

                <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Add joy to the record
                  <textarea
                    required
                    value={entryText}
                    onChange={(event) => setEntryText(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 px-3 py-2 min-h-[100px]"
                    placeholder="Example: Patron said our digital literacy class helped them apply for a new job."
                  />
                </label>

                <div className="flex justify-end">
                  <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-lsc-orange text-white px-4 py-2 font-medium hover:bg-lsc-orange-dark transition-colors">
                    <Send className="w-4 h-4" />
                    Save positivity entry
                  </button>
                </div>
              </form>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Documented praise</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">{positivitySummary.praiseCount}</p>
              </article>
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Balance tracker</p>
                <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mt-1">{positivitySummary.ratioLabel}</p>
              </article>
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Win of the day posts</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">{monthlyDigest.win}</p>
              </article>
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Program celebrations</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">{monthlyDigest.program}</p>
              </article>
            </section>

            <section className="bg-white dark:bg-earth-800 rounded-xl shadow-soft-sm p-6">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-lsc-orange" />
                Monthly positivity digest
              </h2>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-sm">
                <p><strong>{monthlyDigest.feedback}</strong> positive patron feedback entries</p>
                <p><strong>{monthlyDigest['thank-you']}</strong> thank-you notes stored</p>
                <p><strong>{monthlyDigest.compliment}</strong> compliments ready to forward</p>
                <p><strong>{monthlyDigest.story}</strong> heartwarming patron stories</p>
                <p><strong>{monthlyDigest.appreciation}</strong> staff appreciation moments</p>
                <p><strong>{monthlyDigest.win}</strong> win-of-the-day shares</p>
              </div>
            </section>

            <section className="bg-white dark:bg-earth-800 rounded-xl shadow-soft-sm p-6">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <Heart className="w-5 h-5 text-lsc-orange" />
                Joy board
              </h2>
              {entries.length === 0 ? (
                <p className="mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No entries yet. Start with one compliment, one success, or one story that helped a patron.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {entries.slice(0, 15).map((entry) => (
                    <li key={entry.id} className="rounded-lg border border-lsc-border dark:border-earth-700 p-3">
                      <p className="text-xs uppercase tracking-wide text-lsc-orange font-semibold">{entryTypeLabels[entry.type]}</p>
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream mt-1">{entry.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2"><MessageSquareHeart className="w-4 h-4 text-lsc-orange" />Compliment forwarding</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">Copy names and quotes from the joy board into your staff channels to make praise visible fast.</p>
              </article>
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2"><Trophy className="w-4 h-4 text-lsc-orange" />Remember why we do this</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">Use one story from this page in team huddles each week to reconnect staff with impact.</p>
              </article>
              <article className="bg-white dark:bg-earth-800 rounded-xl p-4 shadow-soft-sm md:col-span-2">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2"><BookHeart className="w-4 h-4 text-lsc-orange" />Thank-you note repository</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">Log quick notes from cards, email replies, and verbal thanks so none of that care gets lost.</p>
              </article>
            </section>
          </main>
        </div>
      </div>
    </div>
  )
}
