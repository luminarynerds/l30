/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpen, Users, Globe, Wrench, Sparkles,
  ChevronDown, ChevronUp, Check, Clock, Mail,
  Lock, Zap,
} from 'lucide-react'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useBranding } from '@/contexts/BrandingContext'
import { getDemoFeatures, toggleDemoFeature } from '@/api/demo-api'
import type { DemoFeatures } from '@/api/demo-api'

// ── Toggle Switch ────────────────────────────────────────────────

function ToggleSwitch({ enabled, onChange, disabled }: {
  enabled: boolean
  onChange: () => void
  disabled?: boolean
}) {
  return (
    <button
      role="switch"
      aria-checked={enabled}
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition-colors duration-200 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-earth-800 ${
        enabled ? 'bg-[#8B5E5E]' : 'bg-earth-300 dark:bg-earth-600'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-lsc-white shadow-sm transform transition-transform duration-200 ${
          enabled ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

// ── Tier Data ────────────────────────────────────────────────────

interface Feature {
  id: string
  name: string
  description: string
  href?: string
  planned?: boolean
}

interface Tier {
  id: string
  name: string
  icon: React.ElementType
  description: string
  locked: boolean
  features: Feature[]
}

const TIERS: Tier[] = [
  {
    id: 'essentials',
    name: 'Essentials',
    icon: BookOpen,
    description: 'The foundation — catalog, circulation, patrons, branches',
    locked: true,
    features: [
      { id: 'catalog', name: 'Catalog', description: 'Search, browse, and manage your collection', href: '/catalog' },
      { id: 'circulation', name: 'Circulation', description: 'Check-outs, returns, holds, and fines', href: '/account' },
      { id: 'patron_management', name: 'Patron Management', description: 'Library cards, accounts, and household management', href: '/card-application' },
      { id: 'branches', name: 'Branches', description: 'Multi-branch hours, locations, and settings', href: '/branches' },
    ],
  },
  {
    id: 'community',
    name: 'Community',
    icon: Users,
    description: 'Bring your community through the doors',
    locked: false,
    features: [
      { id: 'events', name: 'Events & Programs', description: 'Calendar, registration, and attendance tracking', href: '/events' },
      { id: 'book_clubs', name: 'Book Clubs', description: 'Discussion groups with reading schedules', href: '/book-clubs' },
      { id: 'reading_programs', name: 'Reading Programs', description: 'Summer reading, challenges, and badges', href: '/programs' },
      { id: 'youth_services', name: 'Youth Services', description: 'Homework help, coding tracks, teen mentors', href: '/youth' },
    ],
  },
  {
    id: 'digital',
    name: 'Digital',
    icon: Globe,
    description: 'Your library, beyond the building',
    locked: false,
    features: [
      { id: 'ebooks', name: 'eBooks & Audiobooks', description: 'Digital lending with DRM-free options', href: '/digital' },
      { id: 'indie_vault', name: 'Indie Vault', description: 'Support local authors with digital access cards', href: '/digital' },
      { id: 'streaming', name: 'Streaming', description: 'Video and music streaming for patrons', href: '/streaming', planned: true },
      { id: 'databases', name: 'Database Subscriptions', description: 'Research databases and digital resources', href: '/databases' },
      { id: 'gutenberg', name: 'Free eBooks', description: 'Project Gutenberg and Standard Ebooks integration', href: '/gutenberg' },
    ],
  },
  {
    id: 'staff_tools',
    name: 'Staff Tools',
    icon: Wrench,
    description: 'Let your staff focus on people, not paperwork',
    locked: false,
    features: [
      { id: 'workflows', name: 'Workflows', description: 'Automated task routing and approval chains', planned: true },
      { id: 'analytics', name: 'Analytics', description: 'Usage stats, collection analysis, and reports' },
      { id: 'scheduling', name: 'Scheduling', description: 'Staff scheduling with shift swap board', planned: true },
      { id: 'inventory', name: 'Inventory', description: 'Barcode scanning, weeding, and shelf reading' },
      { id: 'staff_messaging', name: 'Staff Messaging', description: 'Internal message board and announcements', planned: true },
      { id: 'shift_swap', name: 'Shift Swap', description: 'Peer-to-peer shift trading with approval', planned: true },
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced',
    icon: Sparkles,
    description: 'The stuff no other ILS does',
    locked: false,
    features: [
      { id: 'ai_tools', name: 'AI Tools', description: 'AI-powered cataloging, recommendations, and search', href: '/ai' },
      { id: 'home_delivery', name: 'Home Delivery', description: 'Homebound patron delivery with route optimization', href: '/home-delivery' },
      { id: 'makerspace', name: 'Makerspace', description: '3D printers, laser cutters, and equipment booking', href: '/makerspace' },
      { id: 'genealogy', name: 'Genealogy', description: 'Family tree builder and research tools', href: '/genealogy' },
      { id: 'legal_resources', name: 'Legal Resources', description: 'Legal forms, calculators, and document wizard', href: '/legal' },
    ],
  },
]

// ── Dashboard ────────────────────────────────────────────────────

export default function DemoDashboardPage(): React.ReactElement {
  const branding = useBranding()
  usePageTitle('Demo Dashboard')
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || localStorage.getItem('demo_token') || ''
  const staticMode = !token

  const [libraryName, setLibraryName] = useState(localStorage.getItem('demo_library_name') || 'Your Library')
  const [daysRemaining, setDaysRemaining] = useState(7)
  const [features, setFeatures] = useState<DemoFeatures>({})
  const [expandedTiers, setExpandedTiers] = useState<Set<string>>(new Set(token ? ['essentials'] : TIERS.map(t => t.id)))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [togglingFeature, setTogglingFeature] = useState<string | null>(null)

  // Load features from API (skip in static mode)
  useEffect(() => {
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- initial state for static mode
      setLibraryName(branding.library_name)
      setLoading(false)
      return
    }
    getDemoFeatures(token)
      .then(data => {
        setFeatures(data.feature_flags)
        setLibraryName(data.library_name)
        setDaysRemaining(data.days_remaining)
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }, [token])

  useEffect(() => {
    if (!token && branding.library_name) {
      setLibraryName(branding.library_name)
    }
  }, [token, branding.library_name])

  const toggleTier = useCallback(async (tierId: string, enabled: boolean) => {
    if (!token) return
    setTogglingFeature(tierId)
    try {
      const updated = await toggleDemoFeature(token, tierId, { enabled })
      setFeatures(updated)
      setError(null)
      // Auto-expand tier when toggling on
      if (enabled) {
        setExpandedTiers(prev => new Set(prev).add(tierId))
      }
    } catch {
      setError('Failed to update. Please try again.')
    }
    setTogglingFeature(null)
  }, [token])

  const toggleFeature = useCallback(async (tierId: string, featureId: string, enabled: boolean) => {
    if (!token) return
    setTogglingFeature(`${tierId}.${featureId}`)
    try {
      const updated = await toggleDemoFeature(token, tierId, { feature: featureId, enabled })
      setFeatures(updated)
      setError(null)
    } catch {
      setError('Failed to update. Please try again.')
    }
    setTogglingFeature(null)
  }, [token])

  const toggleExpanded = (tierId: string) => {
    setExpandedTiers(prev => {
      const next = new Set(prev)
      if (next.has(tierId)) next.delete(tierId)
      else next.add(tierId)
      return next
    })
  }

  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(null), 5000)
    return () => clearTimeout(timer)
  }, [error])

  // Count features
  let activeCount = 0
  let totalCount = 0
  for (const tier of TIERS) {
    for (const f of tier.features) {
      totalCount++
      if (features[tier.id]?.features?.[f.id]) activeCount++
    }
  }

  const isTierEnabled = (tierId: string) => staticMode ? true : (features[tierId]?.enabled ?? (tierId === 'essentials'))
  const isFeatureEnabled = (tierId: string, featureId: string) => staticMode ? true : (features[tierId]?.features?.[featureId] ?? (tierId === 'essentials'))

  const tierActiveCount = (tier: Tier) =>
    tier.features.filter(f => isFeatureEnabled(tier.id, f.id)).length

  const contactEmail = branding.contact_email || 'hello@l30.org'

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#8B5E5E] border-t-transparent rounded-full motion-safe:animate-spin mx-auto mb-4" />
          <p className="text-earth-600">Loading your library...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Demo Banner — only shown with active demo token */}
      {!staticMode && (
        <div className="bg-[#8B5E5E]/10 border-b border-[#8B5E5E]/20">
          <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-[#8B5E5E]" aria-hidden="true" />
              <span className="text-lsc-dark dark:text-lsc-cream">
                Demo — <strong>{daysRemaining} days remaining</strong>
              </span>
            </div>
            <a
              href={`mailto:${contactEmail}?subject=Demo Inquiry`}
              className="flex items-center gap-1.5 text-sm text-[#8B5E5E] hover:text-[#6E4A4A] transition-colors font-medium min-h-[44px] px-2"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              Talk to us
            </a>
          </div>
        </div>
      )}

      {/* Welcome */}
      <div className="max-w-5xl mx-auto px-4 pt-8 pb-6">
        <h1 className="font-serif text-3xl text-lsc-dark dark:text-lsc-cream mb-2">
          {staticMode ? 'Everything your library needs' : `Welcome to ${libraryName}`}
        </h1>
        <p className="text-earth-600 dark:text-earth-400">
          {staticMode
            ? 'Catalog, circulation, digital lending, events, staff tools, and more. All open source.'
            : 'Your essentials are ready \u2014 explore at your own pace.'}
        </p>
      </div>

      {error && (
        <div className="max-w-5xl mx-auto px-4 mt-4">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3" role="alert">
            <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
          </div>
        </div>
      )}

      {/* Tier Cards */}
      <div className="max-w-5xl mx-auto px-4 space-y-4">
        {TIERS.map(tier => {
          const TierIcon = tier.icon
          const expanded = expandedTiers.has(tier.id)
          const enabled = isTierEnabled(tier.id)
          const activeInTier = tierActiveCount(tier)
          const isToggling = togglingFeature === tier.id

          return (
            <div
              key={tier.id}
              className={`bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border transition-colors duration-300 ${
                enabled
                  ? 'border-[#8B5E5E]/30 dark:border-[#8B5E5E]/20'
                  : 'border-lsc-border dark:border-earth-700'
              }`}
            >
              {/* Tier Header */}
              <div className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${
                    enabled
                      ? 'bg-[#8B5E5E]/10'
                      : 'bg-earth-100 dark:bg-earth-700'
                  }`}
                >
                  <TierIcon
                    className={`w-5 h-5 transition-colors duration-300 ${
                      enabled ? 'text-[#8B5E5E]' : 'text-earth-600'
                    }`}
                    aria-hidden="true"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      {tier.name}
                    </h2>
                    {tier.locked && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full">
                        <Zap className="w-3 h-3" aria-hidden="true" />
                        Running
                      </span>
                    )}
                  </div>
                  <p className="hidden sm:block text-sm text-earth-600 dark:text-earth-400 mt-0.5">
                    {tier.description}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-earth-600 whitespace-nowrap">
                    {activeInTier} of {tier.features.length}
                  </span>

                  {!staticMode && (tier.locked ? (
                    <div className="flex items-center gap-1 text-earth-600">
                      <Lock className="w-4 h-4" aria-hidden="true" />
                    </div>
                  ) : (
                    <ToggleSwitch
                      enabled={enabled}
                      onChange={() => toggleTier(tier.id, !enabled)}
                      disabled={isToggling}
                    />
                  ))}

                  <button
                    onClick={() => toggleExpanded(tier.id)}
                    className="p-2 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors focus:ring-2 focus:ring-lsc-orange min-h-[44px] min-w-[44px] flex items-center justify-center"
                    aria-expanded={expanded}
                    aria-label={`${expanded ? 'Collapse' : 'Expand'} ${tier.name}`}
                  >
                    {expanded ? (
                      <ChevronUp className="w-5 h-5 text-earth-600" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-earth-600" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded Features */}
              {expanded && (
                <div className="border-t border-earth-100 dark:border-earth-700">
                  {tier.features.map((feature, idx) => {
                    const fEnabled = isFeatureEnabled(tier.id, feature.id)
                    const isFeatureToggling = togglingFeature === `${tier.id}.${feature.id}`

                    return (
                      <div
                        key={feature.id}
                        className={`flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-3.5 ${
                          idx < tier.features.length - 1 ? 'border-b border-earth-50 dark:border-earth-700/50' : ''
                        } motion-safe:animate-fade-in`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                            fEnabled
                              ? 'bg-[#8B5E5E] scale-100'
                              : 'bg-earth-200 dark:bg-earth-600 scale-90'
                          }`}
                        >
                          {fEnabled && (
                            <Check className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          {fEnabled && feature.href ? (
                            <Link
                              to={feature.href}
                              className="text-sm font-medium text-[#8B5E5E] hover:text-[#6E4A4A] underline underline-offset-2 transition-colors duration-200"
                            >
                              {feature.name} →
                            </Link>
                          ) : (
                            <p className={`text-sm font-medium transition-colors duration-200 ${
                              fEnabled ? 'text-lsc-dark dark:text-lsc-cream' : 'text-earth-600'
                            }`}>
                              {feature.name}
                            </p>
                          )}
                          {feature.planned && (
                            <span className="text-[10px] font-medium text-earth-400 bg-earth-100 dark:bg-earth-700 px-1.5 py-0.5 rounded ml-1.5">
                              Planned
                            </span>
                          )}
                          <p className="text-xs text-earth-600 dark:text-earth-600 mt-0.5">
                            {feature.description}
                          </p>
                        </div>

                        {!staticMode && !tier.locked && (
                          <ToggleSwitch
                            enabled={fEnabled}
                            onChange={() => toggleFeature(tier.id, feature.id, !fEnabled)}
                            disabled={isFeatureToggling}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Bottom Status Bar */}
      {!staticMode && <div className="fixed bottom-0 left-0 right-0 bg-lsc-white dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {activeCount === totalCount
                ? 'All features active — this is your library.'
                : `${activeCount} of ${totalCount} features active`}
            </span>
          </div>
          {activeCount === totalCount ? (
            <a
              href={`mailto:${contactEmail}?subject=Demo — Ready to Talk`}
              className="inline-flex items-center gap-2 bg-[#8B5E5E] hover:bg-[#6E4A4A] text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors duration-200 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 min-h-[44px]"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              Let's talk
            </a>
          ) : (
            <div className="w-48 h-2 bg-earth-100 dark:bg-earth-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#8B5E5E] rounded-full transition-all duration-500 ease-out"
                style={{ width: `${totalCount > 0 ? (activeCount / totalCount) * 100 : 0}%` }}
              />
            </div>
          )}
        </div>
      </div>}
    </div>
  )
}
