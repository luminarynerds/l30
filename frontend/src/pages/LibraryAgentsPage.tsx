/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { Sparkles, Users, Shield } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { getAgents } from '../api/library-agents-api'
import type { LibraryAgent } from '../api/library-agents-api'
import { useAuth } from '../contexts/AuthContext'
import ZoneCard from '../components/patron-agents/ZoneCard'
import AgentDetailPanel from '../components/patron-agents/AgentDetailPanel'
import AgentAvatar from '../components/patron-agents/AgentAvatar'
import ChatModal from '../components/patron-agents/ChatModal'
import KnowledgeBaseSection from '../components/patron-agents/KnowledgeBaseSection'
import { LIBRARY_ZONES, assignAgentsToZones } from '../components/patron-agents/patron-agents-data'

export default function LibraryAgentsPage(): React.ReactElement {
  const { token } = useAuth()
  const [agents, setAgents] = useState<LibraryAgent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null)
  const [chatAgent, setChatAgent] = useState<LibraryAgent | null>(null)
  const [spotlightIndex, setSpotlightIndex] = useState(0)
  const detailRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getAgents(token || undefined)
        setAgents(data.filter(a => a.is_active))
      } catch {
        setLoadError('Unable to load agents. Please refresh and try again.')
      } finally {
        setIsLoading(false)
      }
    }
    void load()
  }, [token])

  useEffect(() => {
    if (agents.length === 0) return
    const interval = setInterval(() => {
      setSpotlightIndex(i => (i + 1) % agents.length)
    }, 8000)
    return () => clearInterval(interval)
  }, [agents.length])

  const zoneMap = assignAgentsToZones(agents)

  const handleZoneClick = (zoneId: string) => {
    setSelectedZoneId(prev => prev === zoneId ? null : zoneId)
    setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 100)
  }

  const handleStartChat = useCallback((agent: LibraryAgent) => {
    setChatAgent(agent)
  }, [])

  const selectedZone = LIBRARY_ZONES.find(z => z.id === selectedZoneId)
  const selectedAgents = selectedZoneId ? zoneMap.get(selectedZoneId) || [] : []
  const spotlightAgent = agents[spotlightIndex] || null
  const departments = new Set(agents.map(a => a.department))

  return (
    <>
      <div className="space-y-10">

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-earth-700 via-lsc-brown to-earth-800 dark:from-earth-900 dark:via-earth-800 dark:to-earth-950 px-6 py-12 md:px-12 md:py-16 shadow-[0_18px_60px_-30px_rgba(0,0,0,0.45)]">
          {/* Soft warm glows in opposite corners to break up the rectangle */}
          <div
            className="pointer-events-none absolute -top-24 -right-16 w-80 h-80 rounded-full bg-lsc-rose/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-status-warning-400/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
            aria-hidden="true"
          />
          {/* Soft warm cream wash at the bottom: hints at lamp light on a wood floor */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-lsc-cream/[0.06] to-transparent"
            aria-hidden="true"
          />

          <div className="relative max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-lsc-rose/20 text-lsc-rose-light text-xs font-semibold mb-6 motion-safe:animate-fade-in">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              AI-Powered Library Assistants
            </div>

            <h1 className="font-serif text-3xl md:text-5xl font-bold text-lsc-cream mb-4 leading-tight motion-safe:animate-fade-in">
              Your Library Team,{' '}
              <span className="text-lsc-rose-light">Always Here</span>
            </h1>

            <p className="text-lg text-earth-300 dark:text-earth-400 mb-8 max-w-2xl mx-auto leading-relaxed motion-safe:animate-fade-in">
              Real personalities. Real expertise. Chat with AI versions of our staff &mdash;
              each one crafted from the people who make L30 special.
            </p>

            {!isLoading && agents.length > 0 && (
              <div className="flex items-center justify-center gap-6 md:gap-10 text-earth-300 motion-safe:animate-fade-in">
                <div className="text-center">
                  <p className="text-2xl font-bold text-lsc-cream">{agents.length}</p>
                  <p className="text-xs uppercase tracking-wider">Specialists</p>
                </div>
                <div className="w-px h-8 bg-earth-600" aria-hidden="true" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-lsc-cream">{departments.size}</p>
                  <p className="text-xs uppercase tracking-wider">Departments</p>
                </div>
                <div className="w-px h-8 bg-earth-600" aria-hidden="true" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-lsc-cream">24/7</p>
                  <p className="text-xs uppercase tracking-wider">Available</p>
                </div>
              </div>
            )}
          </div>

          <div className="relative mt-8 flex justify-center motion-safe:animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-earth-600/50 dark:bg-earth-700/50 border border-earth-500/30 text-earth-300 text-xs">
              <Shield className="w-3.5 h-3.5 text-status-success-400" aria-hidden="true" />
              Runs on our servers &middot; Conversations stay private &middot; No third-party tracking
            </div>
          </div>
        </section>

        {spotlightAgent && !isLoading && (
          <section className="motion-safe:animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              <h2 className="font-bold text-earth-700 dark:text-lsc-cream text-sm uppercase tracking-wider">
                Meet a Team Member
              </h2>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6 md:p-8 shadow-soft-sm">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="flex items-center gap-4 flex-shrink-0">
                  <AgentAvatar agent={spotlightAgent} size="xl" />
                  <div className="md:hidden">
                    <h3 className="font-serif text-xl font-bold text-earth-700 dark:text-lsc-cream">
                      {spotlightAgent.name}
                    </h3>
                    <p className="text-sm text-lsc-rose dark:text-lsc-rose-light font-medium">
                      {spotlightAgent.role}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="hidden md:block mb-2">
                    <h3 className="font-serif text-xl font-bold text-earth-700 dark:text-lsc-cream">
                      {spotlightAgent.name}
                    </h3>
                    <p className="text-sm text-lsc-rose dark:text-lsc-rose-light font-medium">
                      {spotlightAgent.role}
                    </p>
                  </div>

                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-4">
                    {spotlightAgent.bio}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {spotlightAgent.specialties.map(s => (
                      <span
                        key={s}
                        className="text-xs px-2 py-1 rounded-lg bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => handleStartChat(spotlightAgent)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose text-white rounded-xl font-semibold hover:bg-lsc-rose/90 active:scale-[0.98] transition-all"
                  >
                    Chat with {spotlightAgent.name}
                  </button>
                </div>

                <div className="flex md:flex-col gap-2 flex-shrink-0 self-center">
                  {agents.map((a, i) => (
                    <button
                      key={a.id}
                      onClick={() => setSpotlightIndex(i)}
                      className={clsx(
                        'w-2.5 h-2.5 rounded-full transition-all',
                        i === spotlightIndex
                          ? 'bg-lsc-rose scale-125'
                          : 'bg-earth-200 dark:bg-earth-600 hover:bg-earth-300'
                      )}
                      aria-label={`Show ${a.name}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        <section>
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
            <h2 className="text-2xl font-serif font-bold text-earth-700 dark:text-lsc-cream">
              Explore the Library
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-400 mb-6 max-w-2xl">
            Click on any area to meet the staff and start a conversation.
          </p>

          {isLoading && (
            <div className="grid md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div
                  key={i}
                  className={clsx(
                    'h-48 bg-earth-100 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse',
                    (i === 2 || i === 6) && 'md:col-span-2'
                  )}
                  aria-hidden="true"
                />
              ))}
            </div>
          )}

          {loadError && (
            <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-5 text-sm text-status-danger-600 dark:text-status-danger-400">
              {loadError}
            </div>
          )}

          {!isLoading && !loadError && (
            <div className="grid md:grid-cols-3 gap-4">
              {LIBRARY_ZONES.map(zone => {
                const zoneAgents = zoneMap.get(zone.id) || []
                if (zoneAgents.length === 0) return null
                return (
                  <ZoneCard
                    key={zone.id}
                    zone={zone}
                    agents={zoneAgents}
                    isSelected={selectedZoneId === zone.id}
                    onSelect={() => handleZoneClick(zone.id)}
                  />
                )
              })}

              {selectedZone && selectedAgents.length > 0 && (
                <div ref={detailRef} className="col-span-full">
                  <AgentDetailPanel
                    agents={selectedAgents}
                    zone={selectedZone}
                    onStartChat={handleStartChat}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        <section className="bg-earth-50 dark:bg-earth-800/50 rounded-xl border border-lsc-border dark:border-earth-700 p-6 md:p-8">
          <h2 className="font-serif text-xl font-bold text-earth-700 dark:text-lsc-cream mb-6">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Pick a spot',
                desc: 'Explore the library map above and find the right specialist for your question.',
              },
              {
                step: '2',
                title: 'Start chatting',
                desc: 'Ask your question in plain language. Our agents understand context and keep track of the conversation.',
              },
              {
                step: '3',
                title: 'Rate & return',
                desc: 'Thumbs up or down helps us improve. Come back anytime \u2014 your library team is always here.',
              },
            ].map(item => (
              <div key={item.step} className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-lsc-rose/10 dark:bg-lsc-rose/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-lsc-rose text-lg">{item.step}</span>
                </div>
                <div>
                  <h3 className="font-serif font-bold text-earth-700 dark:text-lsc-cream mb-1">{item.title}</h3>
                  <p className="text-sm text-earth-600 dark:text-earth-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <KnowledgeBaseSection />
      </div>

      {chatAgent && (
        <ChatModal
          agent={chatAgent}
          token={token}
          onClose={() => setChatAgent(null)}
        />
      )}
    </>
  )
}
