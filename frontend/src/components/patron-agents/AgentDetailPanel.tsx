/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { MessageCircle } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { LibraryAgent } from '../../api/library-agents-api'
import type { LibraryZone } from './types'
import AgentAvatar from './AgentAvatar'

interface AgentDetailPanelProps {
  agents: LibraryAgent[]
  zone: LibraryZone
  onStartChat: (agent: LibraryAgent) => void
}

export default function AgentDetailPanel({ agents, zone, onStartChat }: AgentDetailPanelProps) {
  return (
    <div className={clsx(
      'rounded-xl border-2 p-6 motion-safe:animate-scale-in',
      zone.colors.accent, zone.colors.bg
    )}>
      <div className={clsx('text-xs font-semibold uppercase tracking-wider mb-4', zone.colors.text)}>
        {zone.name}
      </div>
      <div className={clsx('grid gap-6', agents.length > 1 ? 'md:grid-cols-2' : 'grid-cols-1')}>
        {agents.map(agent => (
          <div
            key={agent.id}
            className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700 shadow-soft-sm"
          >
            <div className="flex items-start gap-4 mb-4">
              <AgentAvatar agent={agent} size="lg" />
              <div className="flex-1 min-w-0">
                <h4 className="font-serif text-lg font-bold text-earth-700 dark:text-lsc-cream">
                  {agent.name}
                </h4>
                <p className={clsx('text-sm font-medium', zone.colors.text)}>
                  {agent.role}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className={clsx(
                    'text-xs px-2 py-0.5 rounded-full font-medium capitalize',
                    zone.colors.iconBg, zone.colors.iconText
                  )}>
                    {agent.personality}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                    {agent.department}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-earth-50 dark:bg-earth-900/50 rounded-lg p-3 mb-4 border border-earth-100 dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic leading-relaxed">
                &ldquo;{agent.greeting_message || agent.bio}&rdquo;
              </p>
            </div>

            {agent.can_help_with.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-earth-600 dark:text-earth-400 uppercase tracking-wider mb-2">
                  Can help with
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {agent.can_help_with.map(item => (
                    <span
                      key={item}
                      className="text-xs px-2 py-1 rounded-lg bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => onStartChat(agent)}
              className="w-full py-3 rounded-xl font-semibold text-white transition-all bg-lsc-orange hover:bg-lsc-orange/90 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              Chat with {agent.name}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
