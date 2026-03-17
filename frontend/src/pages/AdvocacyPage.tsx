import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Megaphone,
  MapPin,
  Phone,
  Mail,
  Globe,
  Copy,
  ExternalLink,
  Send,
  FileText,
  Users,
  BookOpen,
  ChevronRight,
  Loader2,
  Search,
  ShieldAlert,
  Flame,
  Library,
  BarChart3,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import api from '@/lib/api-client'
import { useTranslation } from '@/i18n'

// ==================== TypeScript Interfaces ====================

interface RepresentativeInfo {
  name: string
  office: string
  party: string
  level: 'federal' | 'state' | 'local'
  phones?: string[]
  emails?: string[]
  urls?: string[]
  photoUrl?: string
  channels?: { type: string; id: string }[]
}

interface CivicLookupResponse {
  officials: RepresentativeInfo[]
  error?: string
  not_configured?: boolean
}

interface LetterTemplate {
  id: number
  title: string
  subject_line: string
  body_template: string
  target_level: 'federal' | 'state' | 'local' | 'any'
}

// ==================== Ban Tracker Interfaces ====================

interface BanStatsRaw {
  total_reports: number
  total_states: number
  total_catalog_matches?: number
  total_has_in_cataloges?: number
  by_state: Record<string, number>
  by_type: Record<string, number>
  by_reason: Record<string, number>
}

interface BanStatsNormalized {
  total_reports: number
  total_states: number
  total_catalog_matches: number
  by_state: { state: string; count: number }[]
}

interface MostBannedBook {
  title: string
  author: string
  report_count: number
  state_count: number
  states?: string[]
}

function normalizeBanStats(raw: BanStatsRaw): BanStatsNormalized {
  const { t } = useTranslation()
  return {
    total_reports: raw.total_reports ?? 0,
    total_states: raw.total_states ?? 0,
    total_catalog_matches: raw.total_catalog_matches ?? raw.total_has_in_cataloges ?? 0,
    by_state: Object.entries(raw.by_state ?? {})
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count),
  }
}

const US_STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'District of Columbia',
}

// ==================== Static Data ====================

interface ResourceItem {
  name: string
  description: string
  url: string
}

const RESOURCES: ResourceItem[] = [
  {
    name: 'American Library Association (ALA)',
    description: t('advocacy.officeForIntellectualFreedom'),
    url: 'https://www.ala.org/advocacy/intfreedom',
  },
  {
    name: 'PEN America',
    description: t('advocacy.trackingBookBansAcrossThe'),
    url: 'https://pen.org/issue/book-bans/',
  },
  {
    name: 'EveryLibrary',
    description: t('advocacy.politicalActionCommitteeForLibraries'),
    url: 'https://www.everylibrary.org/',
  },
  {
    name: 'ACLU',
    description: t('advocacy.freeSpeechAndCensorshipResources'),
    url: 'https://www.aclu.org/issues/free-speech',
  },
  {
    name: 'Freedom to Read Foundation',
    description: t('advocacy.defendingTheFirstAmendmentIn'),
    url: 'https://www.ftrf.org/',
  },
  {
    name: 'National Coalition Against Censorship',
    description: t('advocacy.promotingFreedomOfThought'),
    url: 'https://ncac.org/',
  },
]

// ==================== Helper Functions ====================

function getPartyColor(party: string): string {
  const p = party?.toLowerCase() ?? ''
  if (p.startsWith('d') || p.includes('democrat')) return 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light'
  if (p.startsWith('r') || p.includes('republican')) return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
  return 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
}

function getPartyAbbrev(party: string): string {
  const p = party?.toLowerCase() ?? ''
  if (p.startsWith('d') || p.includes('democrat')) return 'D'
  if (p.startsWith('r') || p.includes('republican')) return 'R'
  if (p.includes('independent')) return 'I'
  return party?.charAt(0)?.toUpperCase() ?? '?'
}

function getLevelLabel(level: string): string {
  if (level === 'federal') return 'Federal Representatives'
  if (level === 'state') return 'State Representatives'
  return 'Local Officials'
}

function getTargetLevelBadge(level: string): string {
  if (level === 'federal') return 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light'
  if (level === 'state') return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
  if (level === 'local') return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
  return 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// ==================== Sub-components ====================

function RepCard({
  rep,
  isSelected,
  onSelect,
}: {
  rep: RepresentativeInfo
  isSelected: boolean
  onSelect: (rep: RepresentativeInfo) => void
}): React.ReactElement {
  const phone = rep.phones?.[0]
  const email = rep.emails?.[0]
  const website = rep.urls?.[0]

  return (
    <div
      className={`bg-white dark:bg-earth-800 rounded-xl border p-5 cursor-pointer transition-shadow hover:shadow-md ${
        isSelected
          ? 'border-brand-accent dark:border-brand-accent ring-2 ring-brand-accent/30'
          : 'border-earth-200 dark:border-earth-700'
      }`}
      onClick={() => onSelect(rep)}
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect(rep)
      }}
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="flex-shrink-0">
          {rep.photoUrl ? (
            <img
              src={rep.photoUrl}
              alt={rep.name}
              className="w-12 h-12 rounded-full object-cover"
              onError={(e) => {
                const target = e.currentTarget
                target.style.display = 'none'
                const sibling = target.nextElementSibling as HTMLElement | null
                if (sibling) sibling.style.display = 'flex'
              }}
            />
          ) : null}
          <div
            className={`w-12 h-12 rounded-full bg-brand-accent/10 dark:bg-brand-accent/20 items-center justify-center text-brand-accent dark:text-brand-accent-light font-bold text-sm ${
              rep.photoUrl ? 'hidden' : 'flex'
            }`}
            aria-hidden="true"
          >
            {getInitials(rep.name)}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="font-bold text-brand-dark dark:text-brand-cream text-base leading-tight">
              {rep.name}
            </h3>
            {rep.party && (
              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full flex-shrink-0 ${getPartyColor(rep.party)}`}>
                {getPartyAbbrev(rep.party)}
              </span>
            )}
          </div>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-0.5">{rep.office}</p>

          {/* Contact grid */}
          <div className="mt-3 flex flex-col gap-1.5">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light transition-colors"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Call ${rep.name} at ${phone}`}
              >
                <Phone className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{phone}</span>
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light transition-colors"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Email ${rep.name}`}
              >
                <Mail className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{email}</span>
              </a>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light transition-colors"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Visit ${rep.name}'s website`}
              >
                <Globe className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span className="truncate">Official website</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {isSelected && (
        <p className="mt-3 text-xs text-brand-accent dark:text-brand-accent-light font-medium">
          Selected for letter composition
        </p>
      )}
    </div>
  )
}

function RepLevelSection({
  level,
  reps,
  selectedRep,
  onSelectRep,
}: {
  level: 'federal' | 'state' | 'local'
  reps: RepresentativeInfo[]
  selectedRep: RepresentativeInfo | null
  onSelectRep: (rep: RepresentativeInfo) => void
}): React.ReactElement {
  if (reps.length === 0) return <></>
  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
        <h3 className="text-lg font-bold text-brand-dark dark:text-brand-cream">
          {getLevelLabel(level)}
        </h3>
        <span className="text-sm text-brand-dark/50 dark:text-brand-cream/50">({reps.length})</span>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {reps.map((rep) => (
          <RepCard
            key={`${rep.name}-${rep.office}`}
            rep={rep}
            isSelected={selectedRep?.name === rep.name && selectedRep?.office === rep.office}
            onSelect={onSelectRep}
          />
        ))}
      </div>
    </div>
  )
}

// ==================== Main Page Component ====================

export default function AdvocacyPage(): React.ReactElement {
  const { t } = useTranslation()
  // Section 1: Rep lookup state
  const [address, setAddress] = useState('')
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [repResults, setRepResults] = useState<CivicLookupResponse | null>(null)
  const [selectedRep, setSelectedRep] = useState<RepresentativeInfo | null>(null)

  // Ban tracker context state
  const [banStats, setBanStats] = useState<BanStatsNormalized | null>(null)
  const [mostBanned, setMostBanned] = useState<MostBannedBook[]>([])
  const [banDataLoading, setBanDataLoading] = useState(true)

  // Section 2: Letter composer state
  const [templates, setTemplates] = useState<LetterTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(true)
  const [selectedTemplate, setSelectedTemplate] = useState<LetterTemplate | null>(null)
  const [letterBody, setLetterBody] = useState('')

  // Load ban tracker context on mount
  useEffect(() => {
    const loadBanData = async () => {
      try {
        const [statsRaw, banned] = await Promise.all([
          api.get('/api/v1/ban-tracker/public/stats'),
          api.get('/api/v1/ban-tracker/public/most-banned?limit=5'),
        ])
        setBanStats(normalizeBanStats(statsRaw as BanStatsRaw))
        setMostBanned(Array.isArray(banned) ? banned : [])
      } catch {
        // Ban data not available; sections will gracefully hide
      } finally {
        setBanDataLoading(false)
      }
    }
    loadBanData()
  }, [])

  // Load letter templates on mount
  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const data = await api.get('/api/v1/advocacy/letter-templates')
        setTemplates(Array.isArray(data) ? data : data.templates ?? [])
      } catch {
        // Templates not available; silently fail — composer degrades gracefully
        setTemplates([])
      } finally {
        setTemplatesLoading(false)
      }
    }
    loadTemplates()
  }, [])

  // Sync letter body when template changes
  useEffect(() => {
    if (selectedTemplate) {
      setLetterBody(selectedTemplate.body_template)
    }
  }, [selectedTemplate])

  const handleLookup = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = address.trim()
    if (!trimmed) return

    setIsLookingUp(true)
    setRepResults(null)
    setSelectedRep(null)

    try {
      const data: CivicLookupResponse = await api.get(
        `/api/v1/advocacy/reps?address=${encodeURIComponent(trimmed)}`
      )
      setRepResults(data)
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string }
      if (e?.status === 503 || e?.message?.includes('not configured')) {
        setRepResults({ officials: [], not_configured: true })
      } else {
        setRepResults({ officials: [], error: 'Failed to look up representatives. Please try again.' })
      }
    } finally {
      setIsLookingUp(false)
    }
  }

  const handleCopyLetter = async (): Promise<void> => {
    if (!selectedTemplate) return
    const text = `Subject: ${selectedTemplate.subject_line}\n\n${letterBody}`
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t('advocacy.letterCopiedToClipboard'))
    } catch {
      toast.error(t('advocacy.couldNotCopyToClipboard'))
    }
  }

  const handleEmailLetter = (): void => {
    if (!selectedTemplate) return
    const subject = encodeURIComponent(selectedTemplate.subject_line)
    const body = encodeURIComponent(letterBody)
    const to = selectedRep?.emails?.[0] ? encodeURIComponent(selectedRep.emails[0]) : ''
    window.open(`mailto:${to}?subject=${subject}&body=${body}`, '_blank')
  }

  // Group reps by level
  const groupedReps: Record<'federal' | 'state' | 'local', RepresentativeInfo[]> = {
    federal: [],
    state: [],
    local: [],
  }
  if (repResults?.officials) {
    for (const rep of repResults.officials) {
      const lvl = rep.level ?? 'local'
      if (lvl in groupedReps) {
        groupedReps[lvl as 'federal' | 'state' | 'local'].push(rep)
      }
    }
  }

  const hasResults =
    repResults !== null &&
    !repResults.not_configured &&
    !repResults.error &&
    repResults.officials.length > 0

  const hasNoResults =
    repResults !== null &&
    !repResults.not_configured &&
    !repResults.error &&
    repResults.officials.length === 0

  return (
    <StandardPageLayout
      title="Advocacy Hub"
      subtitle={t('advocacy.findYourRepresentativesAndMake')}
      icon={Megaphone}
    >
      {/* Hero gradient banner */}
      <div className="bg-gradient-to-r from-brand-accent to-brand-surface rounded-xl p-8 text-white mb-8 -mt-4">
        <div className="flex items-start gap-4">
          <Megaphone className="w-10 h-10 flex-shrink-0 mt-0.5 opacity-90" aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-bold mb-1">Your Voice Matters</h2>
            <p className="text-white/85 text-base leading-relaxed max-w-2xl">
              Libraries are under pressure. Use the tools below to contact your elected officials, write
              personalized letters, and defend the freedom to read.
            </p>
          </div>
        </div>
      </div>

      {/* Cross-link to ban tracker */}
      <div className="flex items-center gap-2 -mt-4 mb-2">
        <BookOpen className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
        <Link
          to="/ban-tracker"
          className="text-sm text-brand-accent dark:text-brand-accent-light hover:underline font-medium flex items-center gap-1"
        >
          See what books are being banned
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
          Book Ban Tracker
        </Link>
      </div>

      {/* ============================================================
          Ban Context: Impact Stats
      ============================================================ */}
      {!banDataLoading && banStats && banStats.total_reports > 0 && (
        <section aria-labelledby="ban-stats-heading" className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="w-5 h-5 text-red-500 dark:text-red-400" aria-hidden="true" />
            <h2
              id="ban-stats-heading"
              className="text-xl font-bold text-brand-dark dark:text-brand-cream"
            >
              The Scale of the Problem
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5 text-center">
              <div className="flex justify-center mb-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
              <div className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-1">
                {banStats.total_reports.toLocaleString()}
              </div>
              <div className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Ban Reports</div>
            </div>
            <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5 text-center">
              <div className="flex justify-center mb-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                  <BarChart3 className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
              <div className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-1">
                {banStats.total_states}
              </div>
              <div className="text-sm text-brand-dark/60 dark:text-brand-cream/60">States Affected</div>
            </div>
            <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5 text-center">
              <div className="flex justify-center mb-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-brand-accent/10 dark:bg-brand-accent/20 text-brand-accent dark:text-brand-accent-light">
                  <Library className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
              <div className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-1">
                {banStats.total_catalog_matches}
              </div>
              <div className="text-sm text-brand-dark/60 dark:text-brand-cream/60">In Our Catalog</div>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          Ban Context: Most Targeted Books
      ============================================================ */}
      {!banDataLoading && mostBanned.length > 0 && (
        <section aria-labelledby="most-targeted-heading" className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-red-500 dark:text-red-400" aria-hidden="true" />
              <h2
                id="most-targeted-heading"
                className="text-xl font-bold text-brand-dark dark:text-brand-cream"
              >
                Most Targeted Books
              </h2>
            </div>
            <Link
              to="/ban-tracker"
              className="text-sm text-brand-accent dark:text-brand-accent-light hover:underline font-medium flex items-center gap-1"
            >
              View full tracker
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {mostBanned.map((book, idx) => (
              <div
                key={`${book.title}-${idx}`}
                className="flex-shrink-0 w-56 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-brand-dark dark:text-brand-cream leading-tight truncate" title={book.title}>
                      {book.title}
                    </p>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 mt-0.5 truncate" title={book.author}>
                      {book.author}
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1.5">
                      {book.report_count} report{book.report_count !== 1 ? 's' : ''} &middot; {book.state_count} state{book.state_count !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================
          Ban Context: States with Most Bans
      ============================================================ */}
      {!banDataLoading && banStats && banStats.by_state.length > 0 && (
        <section aria-labelledby="state-bans-heading" className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <h2
                id="state-bans-heading"
                className="text-xl font-bold text-brand-dark dark:text-brand-cream"
              >
                Where to Focus Your Letters
              </h2>
            </div>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5">
            <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mb-4">
              States with the most ban activity — your letters matter most here.
            </p>
            <div className="space-y-2.5">
              {banStats.by_state.slice(0, 8).map((entry) => {
                const maxCount = banStats.by_state[0]?.count ?? 1
                const pct = Math.round((entry.count / maxCount) * 100)
                return (
                  <div key={entry.state} className="flex items-center gap-3">
                    <span className="w-8 text-sm font-bold text-brand-dark dark:text-brand-cream text-right flex-shrink-0">
                      {entry.state}
                    </span>
                    <div className="flex-1 h-5 bg-earth-100 dark:bg-earth-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand-accent to-red-500 rounded-full transition-all"
                        style={{ width: `${Math.max(pct, 8)}%` }}
                      />
                    </div>
                    <span className="w-8 text-sm font-semibold text-brand-dark/70 dark:text-brand-cream/70 text-right flex-shrink-0">
                      {entry.count}
                    </span>
                    <span className="hidden sm:inline text-xs text-brand-dark/40 dark:text-brand-cream/40 w-28 truncate">
                      {US_STATE_NAMES[entry.state] ?? entry.state}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          Section 1: Find Your Representatives
      ============================================================ */}
      <section aria-labelledby="reps-heading">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
          <h2
            id="reps-heading"
            className="text-xl font-bold text-brand-dark dark:text-brand-cream"
          >
            Find Your Representatives
          </h2>
        </div>

        {/* Address form */}
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6 mb-6">
          <form onSubmit={handleLookup} className="flex gap-3 flex-col sm:flex-row">
            <div className="flex-1 relative">
              <MapPin
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40"
                aria-hidden="true"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t('advocacy.enterYourFullStreetAddress')}
                className="w-full pl-10 pr-4 py-3 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream placeholder-earth-400 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                aria-label={t('advocacy.streetAddressForRepresentativeLookup')}
                disabled={isLookingUp}
              />
            </div>
            <button
              type="submit"
              disabled={isLookingUp || !address.trim()}
              className="px-6 py-3 bg-brand-accent text-white font-semibold rounded-xl hover:bg-brand-accent/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent dark:focus:ring-offset-earth-800 disabled:opacity-50 flex items-center gap-2 justify-center whitespace-nowrap"
            >
              {isLookingUp ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  Looking up...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" aria-hidden="true" />
                  Find Representatives
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results area */}
        {!repResults && !isLookingUp && (
          <div className="text-center py-10 text-brand-dark/60 dark:text-brand-cream/60">
            <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" aria-hidden="true" />
            <p>{t('advocacy.enterYourAddressAboveTo')}</p>
          </div>
        )}

        {repResults?.not_configured && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-6 text-center">
            <p className="text-amber-800 dark:text-amber-200 mb-3">
              Representative lookup is being configured. In the meantime, visit these resources:
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="https://www.congress.gov/members/find-your-member"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border border-amber-400 dark:border-amber-600 rounded-lg text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors text-sm font-medium"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                congress.gov
              </a>
              <a
                href="https://openstates.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border border-amber-400 dark:border-amber-600 rounded-lg text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors text-sm font-medium"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                openstates.org
              </a>
            </div>
          </div>
        )}

        {repResults?.error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4 text-red-700 dark:text-red-300 text-sm">
            {repResults.error}
          </div>
        )}

        {hasNoResults && (
          <div className="text-center py-10 text-brand-dark/60 dark:text-brand-cream/60">
            <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" aria-hidden="true" />
            <p>{t('advocacy.weCouldnTFindRepresentatives')}</p>
            <p className="text-sm mt-1">{t('advocacy.pleaseTryAMoreComplete')}</p>
          </div>
        )}

        {hasResults && (
          <div>
            {selectedRep && (
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                Click a representative to select them for the letter composer below.
              </p>
            )}
            {!selectedRep && (
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                Click a representative card to select them for the letter composer.
              </p>
            )}
            {(['federal', 'state', 'local'] as const).map((level) => (
              <RepLevelSection
                key={level}
                level={level}
                reps={groupedReps[level]}
                selectedRep={selectedRep}
                onSelectRep={setSelectedRep}
              />
            ))}
          </div>
        )}
      </section>

      {/* ============================================================
          Section 2: Write a Letter
      ============================================================ */}
      <section aria-labelledby="letter-heading">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
          <h2
            id="letter-heading"
            className="text-xl font-bold text-brand-dark dark:text-brand-cream"
          >
            Write a Letter
          </h2>
        </div>

        {/* Template picker */}
        {templatesLoading ? (
          <div className="flex items-center gap-2 py-6 text-brand-dark/60 dark:text-brand-cream/60">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            <span className="text-sm">Loading templates...</span>
          </div>
        ) : templates.length > 0 ? (
          <div className="mb-6">
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-3">
              Choose a template to get started:
            </p>
            <div className="flex flex-wrap gap-3">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => {
                    setSelectedTemplate(tpl)
                    setTimeout(() => document.getElementById('letter-body')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
                  }}
                  className={`px-4 py-3 rounded-xl border text-left transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent ${
                    selectedTemplate?.id === tpl.id
                      ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                      : 'border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-brand-accent/50'
                  }`}
                >
                  <p className="font-semibold text-sm text-brand-dark dark:text-brand-cream">{tpl.title}</p>
                  <span
                    className={`mt-1 inline-block px-2 py-0.5 text-xs font-medium rounded-full ${getTargetLevelBadge(tpl.target_level)}`}
                  >
                    {tpl.target_level}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-6 p-4 bg-earth-50 dark:bg-earth-800/50 rounded-xl border border-earth-200 dark:border-earth-700">
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
              No letter templates are available yet. You can still compose your own letter using the form below.
            </p>
          </div>
        )}

        {/* Composer — shown if a template is selected OR no templates available */}
        {(selectedTemplate !== null || templates.length === 0) && (
          <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
            {/* Recipient line */}
            {selectedRep && (
              <div className="flex items-center gap-2 mb-4 text-sm font-medium text-brand-dark dark:text-brand-cream">
                <Send className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                <span>
                  To: {selectedRep.name}, {selectedRep.office}
                </span>
              </div>
            )}

            {/* Subject line */}
            {selectedTemplate && (
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-brand-dark/50 dark:text-brand-cream/50 mb-1">
                  Subject
                </label>
                <div className="px-4 py-2 bg-earth-50 dark:bg-earth-900/50 border border-earth-200 dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream">
                  {selectedTemplate.subject_line}
                </div>
              </div>
            )}

            {/* Placeholder hint */}
            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mb-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg px-3 py-2">
              Placeholder fields like{' '}
              <code className="font-mono text-amber-700 dark:text-amber-300">{'{your_name}'}</code>,{' '}
              <code className="font-mono text-amber-700 dark:text-amber-300">{'{your_address}'}</code>,{' '}
              <code className="font-mono text-amber-700 dark:text-amber-300">{'{rep_name}'}</code>, and{' '}
              <code className="font-mono text-amber-700 dark:text-amber-300">{'{library_name}'}</code>{' '}
              should be replaced with your personal details before sending.
            </p>

            {/* Body textarea */}
            <div className="mb-4">
              <label htmlFor="letter-body" className="block text-xs font-semibold uppercase tracking-wide text-brand-dark/50 dark:text-brand-cream/50 mb-1">
                Letter Body
              </label>
              <textarea
                id="letter-body"
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                rows={12}
                className="w-full px-4 py-3 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream placeholder-earth-400 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-y text-sm leading-relaxed"
                placeholder={
                  selectedTemplate
                    ? ''
                    : 'Write your letter here. Personalized letters are more effective than form letters — share your own connection to your library and why intellectual freedom matters to you.'
                }
              />
            </div>

            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mb-4 italic">
              Customize the letter below to add your personal perspective — personalized letters are more impactful.
            </p>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleCopyLetter}
                disabled={!letterBody.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent text-white font-semibold rounded-xl hover:bg-brand-accent/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent dark:focus:ring-offset-earth-800 disabled:opacity-50 text-sm"
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
                Copy to Clipboard
              </button>

              <button
                onClick={handleEmailLetter}
                disabled={!letterBody.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-earth-300 dark:border-earth-600 text-brand-dark dark:text-brand-cream font-semibold rounded-xl hover:border-brand-accent hover:text-brand-accent dark:hover:text-brand-accent-light transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent dark:focus:ring-offset-earth-800 disabled:opacity-50 text-sm"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                Open in Email
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ============================================================
          Section 3: Resources
      ============================================================ */}
      <section aria-labelledby="resources-heading">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
          <h2
            id="resources-heading"
            className="text-xl font-bold text-brand-dark dark:text-brand-cream"
          >
            Advocacy Resources
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {RESOURCES.map((resource) => (
            <a
              key={resource.name}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5 hover:shadow-md hover:border-brand-accent/50 dark:hover:border-brand-accent/50 transition-all flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <ExternalLink
                  className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="text-xs text-brand-dark/40 dark:text-brand-cream/40 group-hover:text-brand-accent dark:group-hover:text-brand-accent-light transition-colors ml-auto">
                  Visit →
                </span>
              </div>
              <h3 className="font-bold text-brand-dark dark:text-brand-cream text-sm leading-snug">
                {resource.name}
              </h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                {resource.description}
              </p>
            </a>
          ))}
        </div>
      </section>
    </StandardPageLayout>
  )
}
